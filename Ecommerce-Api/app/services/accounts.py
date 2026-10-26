from sqlalchemy.orm import Session
from app.models.models import User
from app.schemas.accounts import AccountBase
from app.utils.responses import ResponseHandler
from app.core.security import get_current_user


class AccountService:
    @staticmethod
    def get_my_info(db: Session, token):
        user_id = get_current_user(token)
        user = db.query(User).filter(User.id == user_id).first()
        if not user or not user.is_active:
            ResponseHandler.not_found_error("User", user_id)
        return ResponseHandler.get_single_success(user.username, user.id, user)

    @staticmethod
    def edit_my_info(db: Session, token, updated_user):
        user_id = get_current_user(token)
        db_user = db.query(User).filter(User.id == user_id).first()
        if not db_user or not db_user.is_active:
            ResponseHandler.not_found_error("User", user_id)

        allowed_fields = {"username", "email", "full_name"}
        for key, value in updated_user.model_dump().items():
            if key in allowed_fields:
                setattr(db_user, key, value)

        db.commit()
        db.refresh(db_user)
        return ResponseHandler.update_success(db_user.username, db_user.id, db_user)

    @staticmethod
    def remove_my_account(db: Session, token):
        user_id = get_current_user(token)
        db_user = db.query(User).filter(User.id == user_id).first()
        if not db_user:
            ResponseHandler.not_found_error("User", user_id)
        account_data = AccountBase.model_validate(db_user)
        db.delete(db_user)
        db.commit()
        return ResponseHandler.delete_success(account_data.username, account_data.id, account_data)
