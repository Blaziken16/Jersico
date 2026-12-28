from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.models import Category, Product
from app.schemas.categories import CategoryCreate, CategoryUpdate
from app.utils.responses import ResponseHandler


class CategoryService:
    @staticmethod
    def get_all_categories(
        db: Session,
        page: int = 1,
        limit: Optional[int] = None,
        search: str = ""
    ):
        query = db.query(Category).order_by(Category.id.asc())
        if search and search.strip():
            query = query.filter(Category.name.ilike(f"%{search.strip()}%"))

        if limit is not None and limit > 0:
            categories = query.limit(limit).offset((page - 1) * limit).all()
            message = f"Page {page} with {limit} categories"
        else:
            categories = query.all()
            message = f"All {len(categories)} categories"
        return {"message": message, "data": categories}

    @staticmethod
    def get_category(db: Session, category_id: int):
        category = db.query(Category).filter(Category.id == category_id).first()
        if not category:
            ResponseHandler.not_found_error("Category", category_id)
        return ResponseHandler.get_single_success(category.name, category_id, category)

    @staticmethod
    def create_category(db: Session, category: CategoryCreate):
        category_dict = category.model_dump()
        db_category = Category(**category_dict)
        db.add(db_category)
        db.commit()
        db.refresh(db_category)
        return ResponseHandler.create_success(db_category.name, db_category.id, db_category)

    @staticmethod
    def update_category(db: Session, category_id: int, updated_category: CategoryUpdate):
        db_category = db.query(Category).filter(Category.id == category_id).first()
        if not db_category:
            ResponseHandler.not_found_error("Category", category_id)

        for key, value in updated_category.model_dump().items():
            setattr(db_category, key, value)

        db.commit()
        db.refresh(db_category)
        return ResponseHandler.update_success(db_category.name, db_category.id, db_category)

    @staticmethod
    def delete_category(db: Session, category_id: int):
        db_category = db.query(Category).filter(Category.id == category_id).first()
        if not db_category:
            ResponseHandler.not_found_error("Category", category_id)

        assigned_count = (
            db.query(Product)
            .filter(
                (Product.category_id == category_id) |
                (Product.categories.any(Category.id == category_id))
            )
            .count()
        )
        if assigned_count > 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot delete category '{db_category.name}' while {assigned_count} jersey(s) are tagged with it."
            )

        c_id = db_category.id
        c_name = db_category.name
        db.delete(db_category)
        db.commit()
        return {
            "message": f"Category '{c_name}' with id {c_id} deleted successfully",
            "data": {"id": c_id, "name": c_name}
        }
