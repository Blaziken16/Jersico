from pydantic import BaseModel, validator, model_validator
from datetime import datetime
from typing import List, Optional
from app.schemas.categories import CategoryBase


class BaseConfig:
    from_attributes = True


class ProductCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    price: int
    discount_percentage: Optional[float] = 0.0
    rating: Optional[float] = 5.0
    stock: Optional[int] = 50
    brand: Optional[str] = "Nike"
    thumbnail: Optional[str] = None
    images: Optional[List[str]] = None
    is_published: Optional[bool] = True
    category_id: Optional[int] = None
    category_ids: Optional[List[int]] = None

    @validator("discount_percentage", pre=True)
    def validate_discount_percentage(cls, v):
        if v is None:
            return 0.0
        v = float(v)
        if v < 0 or v > 100:
            raise ValueError("discount_percentage must be between 0 and 100")
        return v

    @model_validator(mode="after")
    def ensure_categories(self):
        ordered: List[int] = []
        if self.category_ids:
            for cid in self.category_ids:
                if cid is not None and cid not in ordered:
                    ordered.append(int(cid))
        if not ordered and self.category_id is not None:
            ordered = [int(self.category_id)]
        if not ordered:
            raise ValueError("At least one category must be selected (category_id or category_ids).")
        self.category_ids = ordered
        self.category_id = ordered[0]
        return self

    class Config(BaseConfig):
        pass


class ProductUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    price: Optional[int] = None
    discount_percentage: Optional[float] = None
    rating: Optional[float] = None
    stock: Optional[int] = None
    brand: Optional[str] = None
    thumbnail: Optional[str] = None
    images: Optional[List[str]] = None
    is_published: Optional[bool] = None
    category_id: Optional[int] = None
    category_ids: Optional[List[int]] = None

    class Config(BaseConfig):
        pass


class ProductBase(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    price: int
    discount_percentage: float
    rating: float
    stock: int
    brand: str
    thumbnail: Optional[str] = ""
    images: Optional[List[str]] = []
    is_published: bool
    created_at: datetime
    category_id: int
    category: Optional[CategoryBase] = None
    categories: List[CategoryBase] = []
    category_ids: List[int] = []

    @model_validator(mode="after")
    def sync_categories_fallback(self):
        if not self.categories and self.category is not None:
            self.categories = [self.category]
        if self.category is None and self.categories:
            self.category = self.categories[0]
        if not self.category_ids:
            if self.categories:
                self.category_ids = [c.id for c in self.categories]
            elif self.category_id is not None:
                self.category_ids = [self.category_id]
        return self

    class Config(BaseConfig):
        pass


class ProductOut(BaseModel):
    message: str
    data: ProductBase

    class Config(BaseConfig):
        pass


class ProductsOut(BaseModel):
    message: str
    data: List[ProductBase]

    class Config(BaseConfig):
        pass


class ProductDelete(BaseModel):
    id: int
    title: str


class ProductOutDelete(BaseModel):
    message: str
    data: ProductDelete
