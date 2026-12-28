from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload, selectinload
from app.models.models import Product, Category
from app.schemas.products import ProductCreate, ProductUpdate
from app.utils.responses import ResponseHandler


def _resolve_categories_ordered(db: Session, requested_ids: List[int]) -> List[Category]:
    """Validate and fetch unique Category objects preserving requested order."""
    ordered_ids: List[int] = []
    for cid in requested_ids:
        if cid is not None and cid not in ordered_ids:
            ordered_ids.append(int(cid))

    if not ordered_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one category must be selected for a jersey."
        )

    found = db.query(Category).filter(Category.id.in_(ordered_ids)).all()
    found_map = {cat.id: cat for cat in found}
    for cid in ordered_ids:
        if cid not in found_map:
            ResponseHandler.not_found_error("Category", cid)

    return [found_map[cid] for cid in ordered_ids]


class ProductService:
    @staticmethod
    def get_all_products(
        db: Session,
        page: int = 1,
        limit: Optional[int] = None,
        search: str = ""
    ):
        query = (
            db.query(Product)
            .options(joinedload(Product.category), selectinload(Product.categories))
            .order_by(Product.id.asc())
        )
        if search and search.strip():
            s = search.strip()
            query = query.filter(
                (Product.title.ilike(f"%{s}%")) |
                (Product.description.ilike(f"%{s}%")) |
                (Product.brand.ilike(f"%{s}%")) |
                (Product.categories.any(Category.name.ilike(f"%{s}%")))
            )

        if limit is not None and limit > 0:
            products = query.limit(limit).offset((page - 1) * limit).all()
            message = f"Page {page} with {limit} products"
        else:
            products = query.all()
            message = f"All {len(products)} products"

        for prod in products:
            if not prod.images or len(prod.images) == 0:
                prod.images = [prod.thumbnail] if prod.thumbnail else []
        return {"message": message, "data": products}

    @staticmethod
    def get_product(db: Session, product_id: int):
        product = (
            db.query(Product)
            .options(joinedload(Product.category), selectinload(Product.categories))
            .filter(Product.id == product_id)
            .first()
        )
        if not product:
            ResponseHandler.not_found_error("Product", product_id)
        if not product.images or len(product.images) == 0:
            product.images = [product.thumbnail] if product.thumbnail else []
        return ResponseHandler.get_single_success(product.title, product_id, product)

    @staticmethod
    def create_product(db: Session, product: ProductCreate):
        requested_ids = product.category_ids or ([product.category_id] if product.category_id is not None else [])
        resolved_categories = _resolve_categories_ordered(db, requested_ids)

        product_dict = product.model_dump(exclude={"category_ids"})
        product_dict["category_id"] = resolved_categories[0].id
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
        db_product.categories = resolved_categories
        db.add(db_product)
        db.commit()
        db.refresh(db_product)
        return ResponseHandler.create_success(db_product.title, db_product.id, db_product)

    @staticmethod
    def update_product(db: Session, product_id: int, updated_product: ProductUpdate):
        db_product = (
            db.query(Product)
            .options(joinedload(Product.category), selectinload(Product.categories))
            .filter(Product.id == product_id)
            .first()
        )
        if not db_product:
            ResponseHandler.not_found_error("Product", product_id)

        data = updated_product.model_dump(exclude_unset=True)
        has_cat_ids = "category_ids" in data and data["category_ids"] is not None
        new_cat_ids = data.pop("category_ids", None)

        if has_cat_ids:
            resolved_categories = _resolve_categories_ordered(db, new_cat_ids)
            db_product.categories = resolved_categories
            db_product.category_id = resolved_categories[0].id
            data.pop("category_id", None)
        elif "category_id" in data and data["category_id"] is not None:
            resolved_categories = _resolve_categories_ordered(db, [data["category_id"]])
            db_product.categories = resolved_categories
            db_product.category_id = resolved_categories[0].id
            data.pop("category_id", None)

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
