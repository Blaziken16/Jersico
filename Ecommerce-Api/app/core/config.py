import os
from typing import Optional
from pydantic_settings import BaseSettings

_env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), ".env")


class Settings(BaseSettings):
    # Direct database connection URL (preferred in production / Neon.tech)
    database_url: Optional[str] = None

    # Individual Database Config (fallback for local dev)
    db_username: Optional[str] = "postgres"
    db_password: Optional[str] = "postgres"
    db_hostname: Optional[str] = "localhost"
    db_port: Optional[str] = "5432"
    db_name: Optional[str] = "ecommerce_db"

    # JWT Config
    secret_key: str = "default_secret_key_change_me_in_production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Cloudinary Cloud Storage Configuration (Free Tier)
    cloudinary_cloud_name: Optional[str] = None
    cloudinary_api_key: Optional[str] = None
    cloudinary_api_secret: Optional[str] = None
    cloudinary_url: Optional[str] = None

    class Config:
        env_file = _env_path
        extra = "ignore"


settings = Settings()
