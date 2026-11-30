from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


class BaseConfig:
    from_attributes = True


class OrderItemCreate(BaseModel):
    product_id: int
    size: str = Field(min_length=1, max_length=10)
    quantity: int = Field(ge=1, le=100)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=10, max_length=20)
    address: str = Field(min_length=5, max_length=300)
    user_email: str = Field(min_length=5, max_length=255, description="Verified Google authenticated email")
    coupon_code: Optional[str] = None
    payment_method: str = Field(default="prepaid", pattern="^(prepaid|cod)$", description="Payment method: prepaid or cod")
    items: List[OrderItemCreate] = Field(min_length=1)


class OrderItemOut(BaseModel):
    id: int
    product_id: Optional[int] = None
    product_title: str
    size: str
    quantity: int
    price: float
    subtotal: float
    image_url: Optional[str] = None

    class Config(BaseConfig):
        pass


class OrderOut(BaseModel):
    id: str
    customer_name: str
    phone: str
    address: str
    user_email: Optional[str] = None
    status: str
    subtotal: Optional[float] = None
    bundle_discount: Optional[float] = 0.0
    coupon_discount: Optional[float] = 0.0
    coupon_code: Optional[str] = None
    delivery_fee: Optional[float] = 0.0
    payment_method: Optional[str] = "prepaid"
    payment_status: Optional[str] = "pending_call"
    total_amount: float
    created_at: datetime
    items: List[OrderItemOut]

    class Config(BaseConfig):
        pass


class OrdersListOut(BaseModel):
    message: str
    data: List[OrderOut]

    class Config(BaseConfig):
        pass


class SingleOrderOut(BaseModel):
    message: str
    data: OrderOut

    class Config(BaseConfig):
        pass


class OrderStatusUpdate(BaseModel):
    status: str


class PaymentStatusUpdate(BaseModel):
    payment_status: str = Field(pattern="^(pending_call|cod_pending|paid|failed)$")


class OrderStatsOut(BaseModel):
    total_orders: int
    pending_orders: int
    total_revenue: float
    total_jerseys: int
