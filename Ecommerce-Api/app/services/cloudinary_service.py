import os
import io
import logging
from typing import Optional, Dict, Any
import cloudinary
import cloudinary.uploader
from app.core.config import settings

logger = logging.getLogger("uvicorn")


def configure_cloudinary() -> bool:
    """
    Initializes Cloudinary from environment variables or settings.
    Supports both individual keys and full CLOUDINARY_URL.
    Returns True if valid configuration is present, False otherwise.
    """
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME") or settings.cloudinary_cloud_name
    api_key = os.getenv("CLOUDINARY_API_KEY") or settings.cloudinary_api_key
    api_secret = os.getenv("CLOUDINARY_API_SECRET") or settings.cloudinary_api_secret
    cloudinary_url = os.getenv("CLOUDINARY_URL") or settings.cloudinary_url

    if cloud_name and api_key and api_secret:
        try:
            cloudinary.config(
                cloud_name=str(cloud_name).strip(),
                api_key=str(api_key).strip(),
                api_secret=str(api_secret).strip(),
                secure=True
            )
            return True
        except Exception as exc:
            logger.warning(f"[Cloudinary] Failed to configure with explicit credentials: {exc}")

    if cloudinary_url and "://" in cloudinary_url:
        try:
            # Parse cloudinary://<api_key>:<api_secret>@<cloud_name>
            url_part = cloudinary_url.split("://", 1)[1]
            creds, c_name = url_part.split("@", 1)
            k, s = creds.split(":", 1)
            cloudinary.config(
                cloud_name=c_name.split("/")[0].strip(),
                api_key=k.strip(),
                api_secret=s.strip(),
                secure=True
            )
            return True
        except Exception as exc:
            logger.warning(f"[Cloudinary] Failed to parse CLOUDINARY_URL: {exc}")

    return False


def is_cloudinary_configured() -> bool:
    """Check if Cloudinary is configured and ready for persistent CDN uploads."""
    return configure_cloudinary()


def upload_image_to_cloudinary(
    content: bytes,
    original_filename: str = "jersey.png",
    folder: str = "jersico/jerseys"
) -> Optional[str]:
    """
    Uploads raw image bytes to Cloudinary persistent CDN storage.
    Applies automatic format and quality optimization (f_auto, q_auto).
    Returns the persistent HTTPS CDN URL, or None if Cloudinary is not configured or fails.
    """
    if not is_cloudinary_configured():
        return None

    try:
        base_name = os.path.splitext(os.path.basename(original_filename))[0]
        # Clean special chars from filename
        clean_name = "".join(c for c in base_name if c.isalnum() or c in ("-", "_")).strip() or "kit"

        upload_result = cloudinary.uploader.upload(
            io.BytesIO(content),
            folder=folder,
            resource_type="image",
            overwrite=True,
            use_filename=True,
            unique_filename=True,
            transformation=[
                {"quality": "auto", "fetch_format": "auto"}
            ]
        )

        secure_url = upload_result.get("secure_url")
        if secure_url:
            logger.info(f"[Cloudinary] Image uploaded successfully to persistent CDN: {secure_url}")
            return secure_url
        return None
    except Exception as exc:
        logger.error(f"[Cloudinary] Upload failed for {original_filename}: {exc}", exc_info=True)
        return None


def get_storage_info() -> Dict[str, Any]:
    """Returns diagnostic metadata about current storage provider."""
    configured = is_cloudinary_configured()
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME") or settings.cloudinary_cloud_name or ""
    return {
        "provider": "cloudinary" if configured else "local_disk",
        "is_persistent": configured,
        "cloud_name": (cloud_name[:4] + "***") if cloud_name else "none",
        "description": (
            "Permanent Cloudinary CDN storage (survives all Render redeploys and restarts)."
            if configured
            else "Temporary container disk storage. Set CLOUDINARY_URL in Render to enable permanent storage."
        )
    }
