from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.db.database import get_db
from app.core.security import check_admin_role
from app.services.coupon_service import CouponService
from app.services.bundle_service import get_bundle_offers_catalog
from app.schemas.coupons import (
    CouponCreate,
    CouponAdminOut,
    CouponRevealOut,
    CouponValidateIn,
    CouponValidateOut,
    BundleOfferOut,
)

router = APIRouter(tags=["Coupons & Bundles"], prefix="/coupons")


# Public: Retrieve all current bundle offer tiers & savings math
@router.get("/bundles", status_code=status.HTTP_200_OK, response_model=List[BundleOfferOut])
def get_bundle_offers():
    return get_bundle_offers_catalog()


# Public: Validate a coupon code for live checkout calculation (Rate limited)
@router.post("/validate", status_code=status.HTTP_200_OK, response_model=CouponValidateOut)
def validate_coupon(
    req: CouponValidateIn,
    request: Request,
    db: Session = Depends(get_db)
):
    client_ip = request.client.host if request.client else "anonymous"
    return CouponService.validate_coupon_request(db, req, client_identifier=client_ip)


# ADMIN ONLY: List all coupon configurations with masked codes
@router.get("/", status_code=status.HTTP_200_OK, response_model=List[CouponAdminOut], dependencies=[Depends(check_admin_role)])
def list_coupons(db: Session = Depends(get_db)):
    return CouponService.list_coupons(db)


# ADMIN ONLY: Create a new secure coupon
@router.post("/", status_code=status.HTTP_201_CREATED, response_model=CouponAdminOut, dependencies=[Depends(check_admin_role)])
def create_coupon(
    coupon_in: CouponCreate,
    db: Session = Depends(get_db)
):
    return CouponService.create_coupon(db, coupon_in)


# ADMIN ONLY: Securely decrypt and reveal full plaintext coupon code
@router.post("/{coupon_id}/reveal", status_code=status.HTTP_200_OK, response_model=CouponRevealOut, dependencies=[Depends(check_admin_role)])
def reveal_coupon(
    coupon_id: int,
    db: Session = Depends(get_db)
):
    return CouponService.reveal_coupon_code(db, coupon_id)


# ADMIN ONLY: Toggle coupon active status
@router.patch("/{coupon_id}/toggle", status_code=status.HTTP_200_OK, response_model=CouponAdminOut, dependencies=[Depends(check_admin_role)])
def toggle_coupon(
    coupon_id: int,
    db: Session = Depends(get_db)
):
    return CouponService.toggle_coupon(db, coupon_id)


# ADMIN ONLY: Delete a coupon
@router.delete("/{coupon_id}", status_code=status.HTTP_200_OK, dependencies=[Depends(check_admin_role)])
def delete_coupon(
    coupon_id: int,
    db: Session = Depends(get_db)
):
    return CouponService.delete_coupon(db, coupon_id)
