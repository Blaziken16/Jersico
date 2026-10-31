import os
from fastapi import HTTPException, Depends, status
from fastapi.security.oauth2 import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.models.models import User
from app.db.database import get_db
from app.core.security import verify_password, get_user_token, get_token_payload, get_current_user, get_password_hash
from app.utils.responses import ResponseHandler
from app.schemas.auth import Signup, ChangePassword, GoogleAuthSyncRequest, GoogleAuthSyncResponse


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")


class AuthService:
    @staticmethod
    async def login(user_credentials: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
        user = db.query(User).filter(User.username == user_credentials.username).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid Credentials")

        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated.")

        if not verify_password(user_credentials.password, user.password):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid Credentials")

        return await get_user_token(id=user.id)

    @staticmethod
    async def signup(db: Session, user: Signup):
        # 1. Enforce password minimum length
        if len(user.password) < 6:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password must be at least 6 characters long."
            )

        # 2. Check duplicate username or email to avoid 500 DB errors
        existing_user = db.query(User).filter(
            (User.username == user.username.strip()) | (User.email == user.email.strip().lower())
        ).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username or email already registered."
            )

        hashed_password = get_password_hash(user.password)
        db_user = User(
            id=None,
            username=user.username.strip(),
            email=user.email.strip().lower(),
            full_name=user.full_name.strip(),
            password=hashed_password,
            role="user",
            is_active=True
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return ResponseHandler.create_success(db_user.username, db_user.id, db_user)

    @staticmethod
    async def get_refresh_token(token: str, db: Session):
        payload = get_token_payload(token)
        if payload.get("type") != "refresh":
            raise ResponseHandler.invalid_token('refresh')

        user_id = payload.get('id', None)
        if not user_id:
            raise ResponseHandler.invalid_token('refresh')

        user = db.query(User).filter(User.id == user_id).first()
        if not user or not user.is_active:
            raise ResponseHandler.invalid_token('refresh')

        return await get_user_token(id=user.id, refresh_token=token)

    @staticmethod
    def change_password(db: Session, token, data: ChangePassword):
        user_id = get_current_user(token)
        user = db.query(User).filter(User.id == user_id).first()
        if not user or not user.is_active:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        if not verify_password(data.current_password, user.password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect."
            )

        if len(data.new_password) < 6:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="New password must be at least 6 characters long."
            )

        user.password = get_password_hash(data.new_password)
        db.commit()
        return {"message": "Password changed successfully."}

    @staticmethod
    async def google_sync(db: Session, data: GoogleAuthSyncRequest) -> GoogleAuthSyncResponse:
        if not data.email or "@" not in data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A valid Google email address is required."
            )

        clean_email = data.email.strip().lower()
        clean_name = data.name.strip() if data.name else clean_email.split("@")[0]

        # Designated Administrator Emails list (scalable, configurable via env or root admin)
        ADMIN_EMAILS = {
            "riashbhupadhyay16123@gmail.com",
            "rishabhupadhyay16123@gmail.com",
            "deeptesh2006@gmail.com",
            "admin@jersico.me"
        }
        env_admin = os.getenv("ADMIN_EMAIL", "").strip().lower()
        if env_admin:
            ADMIN_EMAILS.add(env_admin)

        is_designated_admin = clean_email in ADMIN_EMAILS

        # Query existing user in database
        user = db.query(User).filter(User.email == clean_email).first()

        if user:
            # If user already exists in DB, ensure role matches designated admin status
            if is_designated_admin and user.role != "admin":
                user.role = "admin"
                db.commit()
                db.refresh(user)
            role = user.role
        else:
            role = "admin" if is_designated_admin else "user"
            base_username = clean_email.split("@")[0][:20]
            candidate_username = base_username
            idx = 1
            while db.query(User).filter(User.username == candidate_username).first():
                candidate_username = f"{base_username}_{idx}"
                idx += 1

            user = User(
                id=None,
                username=candidate_username,
                email=clean_email,
                full_name=clean_name,
                password=get_password_hash(f"google_oauth_{candidate_username}"),
                role=role,
                is_active=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        return GoogleAuthSyncResponse(
            email=clean_email,
            role=user.role,
            name=user.full_name or clean_name,
            photo_url=data.photo_url or "",
            status="authenticated"
        )
