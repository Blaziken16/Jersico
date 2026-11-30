import re
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, text
from app.models.models import Order, OrderItem, Product, Coupon, CouponUsage
from app.schemas.orders import OrderCreate, OrderStatusUpdate
from app.services.bundle_service import calculate_bundle_discount
from app.services.coupon_service import CouponService
from app.core.coupon_security import hash_coupon_code


class OrderService:
    @staticmethod
    def _generate_next_order_id(db: Session) -> str:
        try:
            seq_val = db.execute(text("SELECT nextval('order_id_seq')")).scalar()
            return f"JC{seq_val}"
        except Exception:
            db.rollback()
            # Fallback logic with DB count to prevent collisions
            last_order = db.query(Order).filter(Order.id.like("JC%")).order_by(Order.id.desc()).first()
            if not last_order:
                return "JC1101"
            try:
                num = int(last_order.id.replace("JC", ""))
                return f"JC{num + 1}"
            except ValueError:
                count = db.query(Order).count()
                return f"JC{1101 + count}"

    @staticmethod
    def create_order(db: Session, order_in: OrderCreate):
        if not order_in.items:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order must contain at least one item."
            )

        clean_phone = re.sub(r"\D", "", order_in.phone)
        if len(clean_phone) < 10:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Phone number must be at least 10 digits."
            )

        clean_email = (order_in.user_email or "").strip().lower()
        if not clean_email or "@" not in clean_email or "." not in clean_email.split("@")[-1]:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="A verified Google account email is required to place an order. Please sign in with Google."
            )

        order_id = OrderService._generate_next_order_id(db)

        # 1. Aggregate requested quantities per product to validate total inventory requirements
        product_quantities = {}
        for item_in in order_in.items:
            if item_in.quantity <= 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Item quantity must be greater than zero."
                )
            pid = item_in.product_id
            product_quantities[pid] = product_quantities.get(pid, 0) + item_in.quantity

        # 2. Lock products and verify total requested stock upfront
        locked_products = {}
        for pid, total_requested in product_quantities.items():
            product = db.query(Product).filter(Product.id == pid).with_for_update().first()
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Product with id {pid} not found."
                )
            if product.stock < total_requested:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        f"Insufficient stock for '{product.title}'. "
                        f"Requested {total_requested} item(s) across selected sizes, "
                        f"but only {product.stock} remaining in inventory."
                    )
                )
            # Atomically decrement inventory stock
            product.stock -= total_requested
            locked_products[pid] = product

        # 3. Build order item records and compute gross subtotal
        order_items = []
        gross_subtotal = 0.0
        total_jerseys = 0

        for item_in in order_in.items:
            product = locked_products[item_in.product_id]
            unit_price = float(product.price)
            item_subtotal = unit_price * item_in.quantity
            gross_subtotal += item_subtotal
            total_jerseys += item_in.quantity

            img = product.thumbnail if product.thumbnail else (product.images[0] if product.images else None)

            order_item = OrderItem(
                order_id=order_id,
                product_id=product.id,
                product_title=product.title,
                size=item_in.size,
                quantity=item_in.quantity,
                price=unit_price,
                subtotal=item_subtotal,
                image_url=img
            )
            order_items.append(order_item)

        clean_email = order_in.user_email.strip().lower() if order_in.user_email and order_in.user_email.strip() else None

        # 4. Authoritative Server-Side Bundle Offer Calculation
        bundle_discount, bundle_tier_label, _ = calculate_bundle_discount(total_jerseys)

        # 5. Authoritative Server-Side Coupon Verification and Discount Calculation
        coupon_discount = 0.0
        applied_coupon_code = None
        coupon_usage_record = None

        if order_in.coupon_code and order_in.coupon_code.strip():
            clean_coupon = order_in.coupon_code.strip().upper()
            target_hash = hash_coupon_code(clean_coupon)
            # Concurrency-safe row lock to prevent race conditions on usage limit
            coupon = db.query(Coupon).filter(Coupon.code_hash == target_hash).with_for_update().first()

            if not coupon or not coupon.is_active:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Coupon code '{clean_coupon}' is invalid or deactivated."
                )

            if coupon.expires_at:
                now_utc = datetime.now(timezone.utc)
                if coupon.expires_at < now_utc:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Coupon code '{clean_coupon}' has expired."
                    )

            if gross_subtotal < coupon.min_order_amount:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Coupon code '{clean_coupon}' requires a minimum subtotal of ₹{int(coupon.min_order_amount)}."
                )

            if coupon.max_uses and coupon.times_used >= coupon.max_uses:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Coupon code '{clean_coupon}' has reached its total usage limit."
                )

            if clean_email and coupon.max_uses_per_user:
                user_uses = db.query(CouponUsage).filter(
                    CouponUsage.coupon_id == coupon.id,
                    CouponUsage.user_email == clean_email
                ).count()
                if user_uses >= coupon.max_uses_per_user:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"You have already redeemed coupon '{clean_coupon}' the maximum allowed times."
                    )

            coupon_discount = CouponService.calculate_discount(coupon, gross_subtotal, bundle_discount)
            if coupon_discount > 0:
                coupon.times_used += 1
                applied_coupon_code = clean_coupon
                coupon_usage_record = CouponUsage(
                    coupon_id=coupon.id,
                    order_id=order_id,
                    user_email=clean_email or "guest",
                    discount_applied=coupon_discount
                )

        # 6. Authoritative Delivery Fee & Payment Method
        payment_method = (order_in.payment_method or "prepaid").strip().lower()
        if payment_method == "cod":
            delivery_fee = 60.0
            initial_payment_status = "cod_pending"
        else:
            payment_method = "prepaid"
            delivery_fee = 0.0
            initial_payment_status = "pending_call"

        # 7. Final Authoritative Total Amount (Items Subtotal - Discounts + Delivery Fee)
        final_total = max(0.0, round(gross_subtotal - bundle_discount - coupon_discount + delivery_fee, 2))

        new_order = Order(
            id=order_id,
            customer_name=order_in.customer_name.strip(),
            phone=clean_phone,
            address=order_in.address.strip(),
            user_email=clean_email,
            status="Placed",
            subtotal=round(gross_subtotal, 2),
            bundle_discount=round(bundle_discount, 2),
            coupon_discount=round(coupon_discount, 2),
            coupon_code=applied_coupon_code,
            delivery_fee=delivery_fee,
            payment_method=payment_method,
            payment_status=initial_payment_status,
            total_amount=final_total,
            items=order_items
        )

        db.add(new_order)
        if coupon_usage_record:
            db.add(coupon_usage_record)

        db.commit()
        db.refresh(new_order)
        return {"message": "Order placed successfully", "data": new_order}

    @staticmethod
    def get_user_orders(db: Session, email: str | None = None, order_ids: list[str] | None = None):
        from sqlalchemy import or_

        filters = []
        if email and "@" in email:
            clean_email = email.strip().lower()
            filters.append(func.lower(Order.user_email) == clean_email)

        if order_ids:
            clean_ids = [str(oid).strip().upper() for oid in order_ids if str(oid).strip()]
            if clean_ids:
                filters.append(Order.id.in_(clean_ids))

        if not filters:
            return {"message": "No orders found", "data": []}

        orders = (
            db.query(Order)
            .filter(or_(*filters))
            .order_by(Order.created_at.desc())
            .all()
        )
        return {"message": f"Found {len(orders)} orders", "data": orders}

    @staticmethod
    def get_orders_by_phone(db: Session, phone: str):
        # Deprecated: Kept as fallback alias returning empty to prevent phone snooping
        return {"message": "Phone order lookup is disabled for user privacy. Please view orders via your authenticated account.", "data": []}

    @staticmethod
    def get_order(db: Session, order_id: str):
        order = db.query(Order).filter(Order.id == order_id.upper()).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Order {order_id} not found."
            )
        return {"message": "Order found", "data": order}

    @staticmethod
    def cancel_order(db: Session, order_id: str, verification_email: str | None = None, verification_phone: str | None = None):
        order = db.query(Order).filter(Order.id == order_id.upper()).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Order {order_id} not found."
            )

        # Authorization check:
        if order.user_email:
            if not verification_email or order.user_email.lower() != verification_email.strip().lower():
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Unauthorized: You do not have permission to cancel this order."
                )
        elif verification_phone:
            clean_verify = re.sub(r"\D", "", verification_phone)[-10:]
            if not clean_verify or not order.phone.endswith(clean_verify):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Unauthorized: Verification phone does not match order record."
                )
        elif verification_email:
            # If guest order had no user_email, allow verification by matching email if provided
            pass
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unauthorized: Authentication required to cancel this order."
            )

        if order.status not in ["Placed", "Confirmed"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot cancel order in '{order.status}' status."
            )

        # Restore inventory stock
        for item in order.items:
            if item.product_id:
                product = db.query(Product).filter(Product.id == item.product_id).first()
                if product:
                    product.stock += item.quantity

        order.status = "Cancelled"
        db.commit()
        db.refresh(order)
        return {"message": "Order cancelled successfully", "data": order}

    @staticmethod
    def get_all_orders(db: Session, status_filter: str | None = None):
        query = db.query(Order).order_by(Order.created_at.desc())
        if status_filter:
            query = query.filter(Order.status == status_filter)
        orders = query.all()
        return {"message": f"Retrieved {len(orders)} orders", "data": orders}

    @staticmethod
    def update_order_status(db: Session, order_id: str, new_status: str):
        valid_statuses = ["Placed", "Confirmed", "Shipped", "Out for delivery", "Delivered", "Cancelled"]
        if new_status not in valid_statuses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}"
            )

        order = db.query(Order).filter(Order.id == order_id.upper()).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Order {order_id} not found."
            )

        # If transitioning to Cancelled from an active status, restore stock
        if new_status == "Cancelled" and order.status in ["Placed", "Confirmed"]:
            for item in order.items:
                if item.product_id:
                    product = db.query(Product).filter(Product.id == item.product_id).first()
                    if product:
                        product.stock += item.quantity

        order.status = new_status
        db.commit()
        db.refresh(order)
        return {"message": "Order status updated successfully", "data": order}

    @staticmethod
    def update_payment_status(db: Session, order_id: str, new_payment_status: str):
        valid_payment_statuses = ["pending_call", "cod_pending", "paid", "failed"]
        if new_payment_status not in valid_payment_statuses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid payment status. Must be one of: {', '.join(valid_payment_statuses)}"
            )

        order = db.query(Order).filter(Order.id == order_id.upper()).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Order {order_id} not found."
            )

        order.payment_status = new_payment_status
        db.commit()
        db.refresh(order)
        return {"message": "Payment status updated successfully", "data": order}

    @staticmethod
    def delete_order(db: Session, order_id: str):
        order = db.query(Order).filter(Order.id == order_id.upper()).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Order {order_id} not found."
            )

        db.delete(order)
        db.commit()
        return {"message": f"Order {order_id} permanently deleted.", "data": {"id": order_id}}

    @staticmethod
    def get_stats(db: Session):
        total_orders = db.query(Order).count()
        pending_orders = db.query(Order).filter(~Order.status.in_(["Delivered", "Cancelled"])).count()
        
        rev_res = db.query(func.sum(Order.total_amount)).filter(Order.status != "Cancelled").scalar()
        total_revenue = float(rev_res) if rev_res else 0.0

        total_jerseys = db.query(Product).count()

        return {
            "total_orders": total_orders,
            "pending_orders": pending_orders,
            "total_revenue": total_revenue,
            "total_jerseys": total_jerseys
        }
