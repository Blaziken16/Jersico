from sqlalchemy.orm import Session
from app.models.models import Product, Category
from app.schemas.products import ProductCreate, ProductUpdate
from app.utils.responses import ResponseHandler


class ProductService:
    @staticmethod
    def get_all_products(db: Session, page: int, limit: int, search: str = ""):
        query = db.query(Product).order_by(Product.id.asc())
        if search and search.strip():
            s = search.strip()
            query = query.filter(
                (Product.title.ilike(f"%{s}%")) |
                (Product.description.ilike(f"%{s}%")) |
                (Product.brand.ilike(f"%{s}%"))
            )
        products = query.limit(limit).offset((page - 1) * limit).all()
        for prod in products:
            if not prod.images or len(prod.images) == 0:
                prod.images = [prod.thumbnail] if prod.thumbnail else []
        return {"message": f"Page {page} with {limit} products", "data": products}

    @staticmethod
    def get_product(db: Session, product_id: int):
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            ResponseHandler.not_found_error("Product", product_id)
        if not product.images or len(product.images) == 0:
            product.images = [product.thumbnail] if product.thumbnail else []
        return ResponseHandler.get_single_success(product.title, product_id, product)

    @staticmethod
    def create_product(db: Session, product: ProductCreate):
        category_exists = db.query(Category).filter(Category.id == product.category_id).first()
        if not category_exists:
            ResponseHandler.not_found_error("Category", product.category_id)

        product_dict = product.model_dump()
        imgs = product_dict.get("images") or []
        thumb = product_dict.get("thumbnail") or ""

        if not imgs and thumb:
            imgs = [thumb]
        elif imgs and not thumb:
            thumb = imgs[0]
        elif not imgs and not thumb:
            thumb = "/static/jerseys/seed1.webp"
            imgs = [thumb]

        product_dict["images"] = imgs
        product_dict["thumbnail"] = thumb

        if product_dict.get("description") is None:
            product_dict["description"] = f"Official {product.title} Match Kit."

        db_product = Product(**product_dict)
        db.add(db_product)
        db.commit()
        db.refresh(db_product)
        return ResponseHandler.create_success(db_product.title, db_product.id, db_product)

    @staticmethod
    def update_product(db: Session, product_id: int, updated_product: ProductUpdate):
        db_product = db.query(Product).filter(Product.id == product_id).first()
        if not db_product:
            ResponseHandler.not_found_error("Product", product_id)

        data = updated_product.model_dump(exclude_unset=True)
        if "images" in data and data["images"] is not None:
            imgs = data["images"]
            if imgs and not data.get("thumbnail"):
                data["thumbnail"] = imgs[0]
        elif "thumbnail" in data and data["thumbnail"] is not None:
            thumb = data["thumbnail"]
            if thumb and (not db_product.images or len(db_product.images) == 0):
                data["images"] = [thumb]

        for key, value in data.items():
            if value is not None:
                setattr(db_product, key, value)

        db.commit()
        db.refresh(db_product)
        return ResponseHandler.update_success(db_product.title, db_product.id, db_product)

    @staticmethod
    def delete_product(db: Session, product_id: int):
        db_product = db.query(Product).filter(Product.id == product_id).first()
        if not db_product:
            ResponseHandler.not_found_error("Product", product_id)
        title = db_product.title
        p_id = db_product.id
        db.delete(db_product)
        db.commit()
        return {"message": f"Product '{title}' with id {p_id} successfully deleted", "data": {"id": p_id, "title": title}}
