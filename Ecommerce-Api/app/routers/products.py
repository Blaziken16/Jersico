import os
import time
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status, UploadFile, File, HTTPException
from app.db.database import get_db
from app.services.products import ProductService
from sqlalchemy.orm import Session
from app.schemas.products import ProductCreate, ProductOut, ProductsOut, ProductOutDelete, ProductUpdate
from app.core.security import check_admin_role


router = APIRouter(tags=["Products"], prefix="/products")

ALLOWED_IMAGE_EXTENSIONS = {".webp", ".png", ".jpg", ".jpeg"}
ALLOWED_IMAGE_MIMES = {"image/webp", "image/png", "image/jpeg", "image/pjpeg"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB per image


def validate_and_save_image(file: UploadFile, content: bytes) -> str:
    raw_ext = os.path.splitext(file.filename or "")[1].lower()
    if raw_ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file extension '{raw_ext}'. Allowed extensions: {', '.join(sorted(ALLOWED_IMAGE_EXTENSIONS))}"
        )

    if file.content_type and file.content_type.lower() not in ALLOWED_IMAGE_MIMES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid MIME type '{file.content_type}'. Must be an image (WebP, PNG, JPG)."
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size exceeds maximum allowed limit of 10MB."
        )

    static_dir = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
        "static",
        "jerseys"
    )
    os.makedirs(static_dir, exist_ok=True)
    unique_suffix = uuid.uuid4().hex[:8]
    filename = f"kit_{int(time.time() * 1000)}_{unique_suffix}{raw_ext}"
    file_path = os.path.join(static_dir, filename)
    with open(file_path, "wb") as buffer:
        buffer.write(content)
    return f"/static/jerseys/{filename}"


# Get All Products
@router.get("/", status_code=status.HTTP_200_OK, response_model=ProductsOut)
def get_all_products(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Items per page"),
    search: str | None = Query("", description="Search based title of products"),
):
    return ProductService.get_all_products(db, page, limit, search)


# Upload Product Image (Admin Only - Supports Single and Multiple files)
@router.post("/upload", dependencies=[Depends(check_admin_role)])
async def upload_image(
    file: Optional[UploadFile] = File(None),
    files: Optional[List[UploadFile]] = File(None),
):
    upload_list: List[UploadFile] = []
    if isinstance(files, list):
        upload_list.extend(files)
    if isinstance(file, UploadFile):
        upload_list.append(file)
    if not upload_list:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No image file provided for upload."
        )

    saved_urls = []
    for f in upload_list:
        content = await f.read()
        saved_urls.append(validate_and_save_image(f, content))

    return {
        "url": saved_urls[0],
        "urls": saved_urls
    }


# Dedicated Upload Multiple Images Endpoint (Admin Only)
@router.post("/upload-multiple", dependencies=[Depends(check_admin_role)])
async def upload_multiple_images(
    files: List[UploadFile] = File(...)
):
    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one image file must be provided."
        )

    saved_urls = []
    for f in files:
        content = await f.read()
        saved_urls.append(validate_and_save_image(f, content))

    return {
        "urls": saved_urls,
        "url": saved_urls[0] if saved_urls else ""
    }


# Get Product By ID
@router.get("/{product_id}", status_code=status.HTTP_200_OK, response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    return ProductService.get_product(db, product_id)


# Create New Product
@router.post(
    "/",
    status_code=status.HTTP_201_CREATED,
    response_model=ProductOut,
    dependencies=[Depends(check_admin_role)])
def create_product(
        product: ProductCreate,
        db: Session = Depends(get_db)):
    return ProductService.create_product(db, product)


# Update Exist Product
@router.put(
    "/{product_id}",
    status_code=status.HTTP_200_OK,
    response_model=ProductOut,
    dependencies=[Depends(check_admin_role)])
def update_product(
        product_id: int,
        updated_product: ProductUpdate,
        db: Session = Depends(get_db)):
    return ProductService.update_product(db, product_id, updated_product)


# Delete Product By ID
@router.delete(
    "/{product_id}",
    status_code=status.HTTP_200_OK,
    response_model=ProductOutDelete,
    dependencies=[Depends(check_admin_role)])
def delete_product(
        product_id: int,
        db: Session = Depends(get_db)):
    return ProductService.delete_product(db, product_id)
