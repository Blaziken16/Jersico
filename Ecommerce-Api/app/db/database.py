import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from typing import Generator
from app.core.config import settings
from sqlalchemy.engine import URL


# Allow direct DATABASE_URL connection string (e.g. from Neon.tech or Render)
database_url_env = os.getenv("DATABASE_URL") or settings.database_url
if database_url_env:
    # SQLAlchemy 1.4+ expects postgresql:// instead of postgres://
    if database_url_env.startswith("postgres://"):
        database_url_env = database_url_env.replace("postgres://", "postgresql://", 1)
    DATABASE_URL = database_url_env
else:
    DATABASE_URL = URL.create(
        drivername="postgresql",
        username=settings.db_username,
        password=settings.db_password,
        host=settings.db_hostname,
        port=int(settings.db_port),
        database=settings.db_name,
    )

# Configure connection args (Neon.tech requires SSL)
connect_args = {}
str_url = str(DATABASE_URL)
if "neon.tech" in str_url or "sslmode=require" in str_url or os.getenv("DB_SSL", "").lower() in ("true", "require", "1"):
    connect_args["sslmode"] = "require"

# Establish a connection to the PostgreSQL database with auto-reconnect resilience
engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
    pool_recycle=300,
)

# Base class for SQLAlchemy models
Base = declarative_base()

# Connect to the database and provide a session for interacting with it
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
