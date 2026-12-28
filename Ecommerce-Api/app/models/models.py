from sqlalchemy import Boolean, Column, Integer, String, ForeignKey, Float, ARRAY, Enum, Table
from sqlalchemy.sql.expression import text
from sqlalchemy.sql.sqltypes import TIMESTAMP
from sqlalchemy.orm import relationship
from app.db.database import Base


# Association table enabling multiple category tags per jersey product
product_categories = Table(
    "product_categories",
    Base.metadata,
    Column("product_id", Integer, ForeignKey("products.id", ondelete="CASCADE"), primary_key=True),
    Column("category_id", Integer, ForeignKey("categories.id", ondelete="CASCADE"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, nullable=False, unique=True, autoincrement=True)
    username = Column(String, unique=True, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    is_active = Column(Boolean, server_default="True", nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("NOW()"), nullable=False)

    # New column for role
    role = Column(Enum("admin", "user", name="user_roles"), nullable=False, server_default="user")

    # Relationship with carts
    carts = relationship("Cart", back_populates="user")


class Cart(Base):
    __tablename__ = "carts"

    id = Column(Integer, primary_key=True, nullable=False, unique=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("NOW()"), nullable=False)
    total_amount = Column(Float, nullable=False)

    # Relationship with user
    user = relationship("User", back_populates="carts")

    # Relationship with cart items
    cart_items = relationship("CartItem", back_populates="cart")


class CartItem(Base):
    __tablename__ = "cart_items"

    id = Column(Integer, primary_key=True, nullable=False, unique=True, autoincrement=True)
    cart_id = Column(Integer, ForeignKey("carts.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    quantity = Column(Integer, nullable=False)
    subtotal = Column(Float, nullable=False)

    # Relationship with cart and product
    cart = relationship("Cart", back_populates="cart_items")
    product = relationship("Product", back_populates="cart_items")


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, nullable=False, unique=True, autoincrement=True)
    name = Column(String, unique=True, nullable=False)

    # Relationship with products
    products = relationship("Product", back_populates="category")
    tagged_products = relationship(
        "Product",
        secondary=product_categories,
        back_populates="categories",
    )


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, nullable=False, unique=True, autoincrement=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    price = Column(Integer, nullable=False)
    discount_percentage = Column(Float, nullable=False)
    rating = Column(Float, nullable=False)
    stock = Column(Integer, nullable=False)
    brand = Column(String, nullable=False)
    thumbnail = Column(String, nullable=False)
    images = Column(ARRAY(String), nullable=False)
    is_published = Column(Boolean, server_default="True", nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("NOW()"), nullable=False)

    # Primary category (kept for backward compatibility) & multi-category tags
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="CASCADE"), nullable=False)
    category = relationship("Category", back_populates="products")
    categories = relationship(
        "Category",
        secondary=product_categories,
        back_populates="tagged_products",
        order_by="Category.id.asc()",
    )

    # Relationship with cart items
    cart_items = relationship("CartItem", back_populates="product")

    @property
    def category_ids(self):
        if self.categories:
            return [c.id for c in self.categories]
        return [self.category_id] if self.category_id is not None else []


class Order(Base):
    __tablename__ = "orders"

    id = Column(String, primary_key=True, nullable=False, unique=True)  # e.g. JC1001
    customer_name = Column(String, nullable=False)
    phone = Column(String, nullable=False, index=True)
    address = Column(String, nullable=False)
    user_email = Column(String, nullable=True, index=True)
    status = Column(String, nullable=False, server_default="Placed")
    subtotal = Column(Float, nullable=True)  # Gross items total before any discount
    bundle_discount = Column(Float, nullable=False, server_default="0.0")  # Multi-buy discount
    coupon_discount = Column(Float, nullable=False, server_default="0.0")  # Promo code discount
    coupon_code = Column(String, nullable=True, index=True)  # Applied coupon code
    delivery_fee = Column(Float, nullable=False, server_default="0.0")  # 0.0 for prepaid, 60.0 for COD
    payment_method = Column(String, nullable=False, server_default="prepaid")  # 'prepaid' | 'cod'
    payment_status = Column(String, nullable=False, server_default="pending_call")  # 'pending_call', 'cod_pending', 'paid'
    total_amount = Column(Float, nullable=False)  # Final payable amount
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("NOW()"), nullable=False)

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan", lazy="joined")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, nullable=False, unique=True, autoincrement=True)
    order_id = Column(String, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="SET NULL"), nullable=True)
    product_title = Column(String, nullable=False)
    size = Column(String, nullable=False)
    quantity = Column(Integer, nullable=False)
    price = Column(Float, nullable=False)
    subtotal = Column(Float, nullable=False)
    image_url = Column(String, nullable=True)

    order = relationship("Order", back_populates="items")
    product = relationship("Product")


class Coupon(Base):
    __tablename__ = "coupons"

    id = Column(Integer, primary_key=True, nullable=False, unique=True, autoincrement=True)
    code_hash = Column(String, unique=True, nullable=False, index=True)  # SHA-256 hash with salt for secure O(1) lookup
    code_masked = Column(String, nullable=False)  # e.g. 'JER****25' for secure admin view
    encrypted_code = Column(String, nullable=False)  # Encrypted ciphertext for admin reveal only
    description = Column(String, nullable=False, server_default="")
    discount_type = Column(String, nullable=False)  # 'flat' (₹) or 'percent' (%)
    discount_value = Column(Float, nullable=False)  # Flat ₹ value or percentage
    min_order_amount = Column(Float, nullable=False, server_default="0.0")  # Min subtotal to apply
    max_discount_amount = Column(Float, nullable=True)  # Max discount cap for percentage coupons
    max_uses = Column(Integer, nullable=True)  # Total lifetime usage limit (None = unlimited)
    times_used = Column(Integer, nullable=False, server_default="0")  # Usage counter
    max_uses_per_user = Column(Integer, nullable=False, server_default="1")  # Max times single user/email can redeem
    is_active = Column(Boolean, nullable=False, server_default="True")
    expires_at = Column(TIMESTAMP(timezone=True), nullable=True)  # Optional expiry date
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("NOW()"), nullable=False)


class CouponUsage(Base):
    __tablename__ = "coupon_usages"

    id = Column(Integer, primary_key=True, nullable=False, unique=True, autoincrement=True)
    coupon_id = Column(Integer, ForeignKey("coupons.id", ondelete="CASCADE"), nullable=False, index=True)
    order_id = Column(String, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    user_email = Column(String, nullable=False, index=True)  # Lowercased email for per-user usage checks
    discount_applied = Column(Float, nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("NOW()"), nullable=False)

