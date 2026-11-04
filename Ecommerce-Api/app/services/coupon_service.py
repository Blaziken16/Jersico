import time
from datetime import datetime, timezone
from typing import Dict, List, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.models import Coupon, CouponUsage
from app.schemas.coupons import CouponCreate, CouponValidateIn
from app.core.coupon_security import hash_coupon_code, mask_coupon_code, encrypt_coupon_code, decrypt_coupon_code

# In-memory sliding-window rate limiter for coupon validation to prevent dictionary / brute-force attacks
_VALIDATION_ATTEMPTS: Dict[str, List[float]] = {}
RATE_LIMIT_WINDOW_SECONDS = 60
MAX_ATTEMPTS_PER_WINDOW = 6


def _check_rate_limit(key: str) -> None:
    now = time.time()
    attempts = _VALIDATION_ATTEMPTS.get(key, [])
    # Filter attempts within current window
    valid_attempts = [t for t in attempts if now - t < RATE_LIMIT_WINDOW_SECONDS]
    if len(valid_attempts) >= MAX_ATTEMPTS_PER_WINDOW:
        wait_seconds = int(RATE_LIMIT_WINDOW_SECONDS - (now - valid_attempts[0]))
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Too many coupon validation attempts. Please wait {max(1, wait_seconds)} seconds."
        )
    valid_attempts.append(now)
    _VALIDATION_ATTEMPTS[key] = valid_attempts


class CouponService:
    @staticmethod
    def calculate_discount(coupon: Coupon, subtotal: float, bundle_discount: float = 0.0) -> float:
        """Computes applicable coupon discount respecting bundle stack bounds."""
        net_amount = max(0.0, subtotal - bundle_discount)
        if net_amount <= 0:
            return 0.0

        if coupon.discount_type == "flat":
            return min(float(coupon.discount_value), net_amount)
        elif coupon.discount_type == "percent":
            calc = subtotal * (float(coupon.discount_value) / 100.0)
            if coupon.max_discount_amount:
                calc = min(calc, float(coupon.max_discount_amount))
            return min(round(calc, 2), net_amount)
        return 0.0

    @staticmethod
    def validate_coupon_request(
        db: Session,
        req: CouponValidateIn,
        client_identifier: str = ""
    ) -> Dict:
        # Enforce rate limit per IP/identifier to protect against code enumeration
        rate_key = client_identifier or (req.user_email or "anonymous")
        _check_rate_limit(rate_key)

        clean_code = req.code.strip().upper()
        target_hash = hash_coupon_code(clean_code)

        coupon = db.query(Coupon).filter(Coupon.code_hash == target_hash).first()
        if not coupon:
            return {
                "valid": False,
                "code": clean_code,
                "discount_type": "none",
                "discount_value": 0.0,
                "discount_amount": 0.0,
                "description": "",
                "message": f"Coupon '{clean_code}' is invalid or does not exist."
            }

        if not coupon.is_active:
            return {
                "valid": False,
                "code": clean_code,
                "discount_type": coupon.discount_type,
                "discount_value": coupon.discount_value,
                "discount_amount": 0.0,
                "description": coupon.description,
                "message": f"Coupon '{clean_code}' has been deactivated."
            }

        if coupon.expires_at:
            now_utc = datetime.now(timezone.utc)
            if coupon.expires_at < now_utc:
                return {
                    "valid": False,
                    "code": clean_code,
                    "discount_type": coupon.discount_type,
                    "discount_value": coupon.discount_value,
                    "discount_amount": 0.0,
                    "description": coupon.description,
                    "message": f"Coupon '{clean_code}' expired on {coupon.expires_at.strftime('%d %b %Y')}."
                }

        if req.subtotal < coupon.min_order_amount:
            return {
                "valid": False,
                "code": clean_code,
                "discount_type": coupon.discount_type,
                "discount_value": coupon.discount_value,
                "discount_amount": 0.0,
                "description": coupon.description,
                "message": f"Coupon '{clean_code}' requires a minimum subtotal of ₹{int(coupon.min_order_amount)}."
            }

        if coupon.max_uses and coupon.times_used >= coupon.max_uses:
            return {
                "valid": False,
                "code": clean_code,
                "discount_type": coupon.discount_type,
                "discount_value": coupon.discount_value,
                "discount_amount": 0.0,
                "description": coupon.description,
                "message": f"Coupon '{clean_code}' has reached its total usage limit."
            }

        if req.user_email and coupon.max_uses_per_user:
            clean_email = req.user_email.strip().lower()
            user_uses = db.query(CouponUsage).filter(
                CouponUsage.coupon_id == coupon.id,
                CouponUsage.user_email == clean_email
            ).count()
            if user_uses >= coupon.max_uses_per_user:
                return {
                    "valid": False,
                    "code": clean_code,
                    "discount_type": coupon.discount_type,
                    "discount_value": coupon.discount_value,
                    "discount_amount": 0.0,
                    "description": coupon.description,
                    "message": f"You have already redeemed coupon '{clean_code}' the maximum allowed times."
                }

        discount = CouponService.calculate_discount(coupon, req.subtotal, req.bundle_discount or 0.0)
        return {
            "valid": True,
            "code": clean_code,
            "discount_type": coupon.discount_type,
            "discount_value": coupon.discount_value,
            "discount_amount": discount,
            "description": coupon.description,
            "message": f"Coupon '{clean_code}' applied! You save ₹{int(discount)}."
        }

    @staticmethod
    def create_coupon(db: Session, coupon_in: CouponCreate):
        clean_code = coupon_in.code.strip().upper()
        code_hash = hash_coupon_code(clean_code)

        existing = db.query(Coupon).filter(Coupon.code_hash == code_hash).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Coupon code '{clean_code}' already exists."
            )

        code_masked = mask_coupon_code(clean_code)
        encrypted_code = encrypt_coupon_code(clean_code)

        new_coupon = Coupon(
            code_hash=code_hash,
            code_masked=code_masked,
            encrypted_code=encrypted_code,
            description=coupon_in.description.strip() if coupon_in.description else "",
            discount_type=coupon_in.discount_type,
            discount_value=coupon_in.discount_value,
            min_order_amount=coupon_in.min_order_amount or 0.0,
            max_discount_amount=coupon_in.max_discount_amount,
            max_uses=coupon_in.max_uses,
            max_uses_per_user=coupon_in.max_uses_per_user or 1,
            is_active=True,
            expires_at=coupon_in.expires_at,
        )

        db.add(new_coupon)
        db.commit()
        db.refresh(new_coupon)
        return new_coupon

    @staticmethod
    def list_coupons(db: Session) -> List[Coupon]:
        return db.query(Coupon).order_by(Coupon.created_at.desc()).all()

    @staticmethod
    def reveal_coupon_code(db: Session, coupon_id: int) -> Dict:
        coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
        if not coupon:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Coupon with ID {coupon_id} not found."
            )

        try:
            plain_code = decrypt_coupon_code(coupon.encrypted_code)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Unable to securely decrypt coupon code."
            )

        return {
            "id": coupon.id,
            "code": plain_code,
            "code_masked": coupon.code_masked,
            "message": "Plaintext code securely decrypted for authorized admin."
        }

    @staticmethod
    def toggle_coupon(db: Session, coupon_id: int) -> Coupon:
        coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
        if not coupon:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Coupon with ID {coupon_id} not found."
            )

        coupon.is_active = not coupon.is_active
        db.commit()
        db.refresh(coupon)
        return coupon

    @staticmethod
    def delete_coupon(db: Session, coupon_id: int) -> Dict:
        coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
        if not coupon:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Coupon with ID {coupon_id} not found."
            )

        db.delete(coupon)
        db.commit()
        return {"message": f"Coupon {coupon_id} deleted successfully."}
