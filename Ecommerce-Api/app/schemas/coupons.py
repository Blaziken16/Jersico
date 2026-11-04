from pydantic import BaseModel, Field, validator
from typing import Optional, List
from datetime import datetime


class BaseConfig:
    from_attributes = True


class CouponCreate(BaseModel):
    code: str = Field(min_length=3, max_length=30)
    description: Optional[str] = ""
    discount_type: str = Field(description="'flat' for rupee amount or 'percent' for percentage")
    discount_value: float = Field(gt=0, description="Rupee discount or percentage (1-100)")
    min_order_amount: Optional[float] = Field(default=0.0, ge=0)
    max_discount_amount: Optional[float] = Field(default=None, ge=0)
    max_uses: Optional[int] = Field(default=None, ge=1)
    max_uses_per_user: Optional[int] = Field(default=1, ge=1)
    expires_at: Optional[datetime] = None

    @validator("discount_type")
    def validate_type(cls, v):
        clean = v.strip().lower()
        if clean not in ("flat", "percent"):
            raise ValueError("discount_type must be either 'flat' or 'percent'")
        return clean

    @validator("discount_value")
    def validate_value(cls, v, values):
        if values.get("discount_type") == "percent" and v > 100:
            raise ValueError("Percentage discount cannot exceed 100%")
        return v


class CouponAdminOut(BaseModel):
    id: int
    code_masked: str
    description: str
    discount_type: str
    discount_value: float
    min_order_amount: float
    max_discount_amount: Optional[float] = None
    max_uses: Optional[int] = None
    times_used: int
    max_uses_per_user: int
    is_active: bool
    expires_at: Optional[datetime] = None
    created_at: datetime

    class Config(BaseConfig):
        pass


class CouponRevealOut(BaseModel):
    id: int
    code: str
    code_masked: str
    message: str


class CouponValidateIn(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    subtotal: float = Field(ge=0)
    bundle_discount: Optional[float] = Field(default=0.0, ge=0)
    user_email: Optional[str] = None


class CouponValidateOut(BaseModel):
    valid: bool
    code: str
    discount_type: str
    discount_value: float
    discount_amount: float
    description: str
    message: str


class BundleOfferOut(BaseModel):
    id: str
    min_jerseys: int
    discount: float
    badge: str
    title: str
    tagline: str
    description: str
    savings_label: str
