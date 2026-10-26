from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.services.orders import OrderService
from app.schemas.orders import (
    OrderCreate,
    SingleOrderOut,
    OrdersListOut,
    OrderStatusUpdate,
    OrderStatsOut
)
from app.core.security import check_admin_role

router = APIRouter(tags=["Orders"], prefix="/orders")


# Public: Guest Checkout: Create a new order
@router.post("/", status_code=status.HTTP_201_CREATED, response_model=SingleOrderOut)
def create_order(order: OrderCreate, db: Session = Depends(get_db)):
    return OrderService.create_order(db, order)


# Public: Customer Order Tracking by phone
@router.get("/my-orders", status_code=status.HTTP_200_OK, response_model=OrdersListOut)
def get_my_orders(
    phone: str = Query(..., description="Phone number used at checkout"),
    db: Session = Depends(get_db)
):
    return OrderService.get_orders_by_phone(db, phone)


# ADMIN ONLY: Dashboard Metrics (Must be declared before /{order_id})
@router.get("/stats", status_code=status.HTTP_200_OK, response_model=OrderStatsOut, dependencies=[Depends(check_admin_role)])
def get_order_stats(db: Session = Depends(get_db)):
    return OrderService.get_stats(db)


# ADMIN ONLY: List all orders
@router.get("/", status_code=status.HTTP_200_OK, response_model=OrdersListOut, dependencies=[Depends(check_admin_role)])
def get_all_orders(
    status: str | None = Query(None, description="Filter by order status"),
    db: Session = Depends(get_db)
):
    return OrderService.get_all_orders(db, status)


# Public: Track single order by ID (supports both /track/{order_id} and /{order_id})
@router.get("/track/{order_id}", status_code=status.HTTP_200_OK, response_model=SingleOrderOut)
@router.get("/{order_id}", status_code=status.HTTP_200_OK, response_model=SingleOrderOut)
def track_order(order_id: str, db: Session = Depends(get_db)):
    return OrderService.get_order(db, order_id)


# Customer Cancel Order (Requires phone verification or Admin Token)
@router.put("/{order_id}/cancel", status_code=status.HTTP_200_OK, response_model=SingleOrderOut)
def cancel_order(
    order_id: str,
    phone: str | None = Query(None, description="Customer phone number used at checkout for verification"),
    db: Session = Depends(get_db)
):
    return OrderService.cancel_order(db, order_id, phone)


# ADMIN ONLY: Update order status
@router.put("/{order_id}/status", status_code=status.HTTP_200_OK, response_model=SingleOrderOut, dependencies=[Depends(check_admin_role)])
def update_order_status(
    order_id: str,
    update: OrderStatusUpdate,
    db: Session = Depends(get_db)
):
    return OrderService.update_order_status(db, order_id, update.status)


# ADMIN ONLY: Delete order permanently
@router.delete("/{order_id}", status_code=status.HTTP_200_OK, dependencies=[Depends(check_admin_role)])
def delete_order(
    order_id: str,
    db: Session = Depends(get_db)
):
    return OrderService.delete_order(db, order_id)
