from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.models.models import User
from app.schemas.users import UserCreate, UserUpdate, UserBase
from app.utils.responses import ResponseHandler
from app.core.security import get_password_hash


class UserService:
    @staticmethod
    def get_all_users(db: Session, page: int, limit: int, search: str = "", role: str = "user"):
        users = db.query(User).order_by(User.id.asc()).filter(
            User.username.contains(search), User.role == role).limit(limit).offset((page - 1) * limit).all()
        return {"message": f"Page {page} with {limit} users", "data": users}

    @staticmethod
    def get_user(db: Session, user_id: int):
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            ResponseHandler.not_found_error("User", user_id)
        return ResponseHandler.get_single_success(user.username, user_id, user)

    @staticmethod
    def create_user(db: Session, user: UserCreate):
        # Prevent duplicate username or email collisions
        existing_user = db.query(User).filter(
            (User.username == user.username.strip()) | (User.email == user.email.strip().lower())
        ).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username or email already registered."
            )

        hashed_password = get_password_hash(user.password)
        user.password = hashed_password
        db_user = User(
            id=None,
            username=user.username.strip(),
            email=user.email.strip().lower(),
            full_name=user.full_name.strip(),
            password=hashed_password,
            role=user.role or "user",
            is_active=True
        )
        try:
            db.add(db_user)
            db.commit()
            db.refresh(db_user)
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User registration failed due to duplicate database constraint."
            )
        return ResponseHandler.create_success(db_user.username, db_user.id, db_user)

    @staticmethod
    def update_user(db: Session, user_id: int, updated_user: UserUpdate):
        db_user = db.query(User).filter(User.id == user_id).first()
        if not db_user:
            ResponseHandler.not_found_error("User", user_id)

        user_data = updated_user.model_dump()
        if "username" in user_data and user_data["username"]:
            clean_username = user_data["username"].strip()
            dup = db.query(User).filter(User.username == clean_username, User.id != user_id).first()
            if dup:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Username is already in use by another account."
                )
            user_data["username"] = clean_username

        if "email" in user_data and user_data["email"]:
            clean_email = user_data["email"].strip().lower()
            dup = db.query(User).filter(User.email == clean_email, User.id != user_id).first()
            if dup:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email is already in use by another account."
                )
            user_data["email"] = clean_email

        if "password" in user_data and user_data["password"]:
            user_data["password"] = get_password_hash(user_data["password"])

        for key, value in user_data.items():
            setattr(db_user, key, value)

        try:
            db.commit()
            db.refresh(db_user)
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Update failed due to unique constraint conflict."
            )
        return ResponseHandler.update_success(db_user.username, db_user.id, db_user)

    @staticmethod
    def delete_user(db: Session, user_id: int):
        db_user = db.query(User).filter(User.id == user_id).first()
        if not db_user:
            ResponseHandler.not_found_error("User", user_id)
        user_data = UserBase.model_validate(db_user)
        db.delete(db_user)
        db.commit()
        return ResponseHandler.delete_success(user_data.username, user_data.id, user_data)
