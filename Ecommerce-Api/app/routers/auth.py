from fastapi import APIRouter, Depends, status, Header
from sqlalchemy.orm import Session
from app.services.auth import AuthService
from app.db.database import get_db
from fastapi.security.oauth2 import OAuth2PasswordRequestForm
from app.schemas.auth import UserOut, Signup, ChangePassword, GoogleAuthSyncRequest, GoogleAuthSyncResponse
from app.core.security import auth_scheme
from fastapi.security.http import HTTPAuthorizationCredentials


router = APIRouter(tags=["Auth"], prefix="/auth")


@router.post("/signup", status_code=status.HTTP_200_OK, response_model=UserOut)
async def user_signup(
        user: Signup,
        db: Session = Depends(get_db)):
    return await AuthService.signup(db, user)


@router.post("/login", status_code=status.HTTP_200_OK)
async def user_login(
        user_credentials: OAuth2PasswordRequestForm = Depends(),
        db: Session = Depends(get_db)):
    return await AuthService.login(user_credentials, db)


@router.post("/refresh", status_code=status.HTTP_200_OK)
async def refresh_access_token(
        refresh_token: str = Header(),
        db: Session = Depends(get_db)):
    return await AuthService.get_refresh_token(token=refresh_token, db=db)


@router.put("/change-password", status_code=status.HTTP_200_OK)
def change_password(
        data: ChangePassword,
        token: HTTPAuthorizationCredentials = Depends(auth_scheme),
        db: Session = Depends(get_db)):
    return AuthService.change_password(db, token, data)


@router.post("/google-sync", status_code=status.HTTP_200_OK, response_model=GoogleAuthSyncResponse)
async def google_auth_sync(
        data: GoogleAuthSyncRequest,
        db: Session = Depends(get_db)):
    return await AuthService.google_sync(db, data)
