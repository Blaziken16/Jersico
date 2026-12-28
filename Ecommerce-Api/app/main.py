import os
import asyncio
import logging
import urllib.request
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.routers import products, categories, carts, users, auth, accounts, orders, coupons

logger = logging.getLogger("uvicorn")


async def keep_alive_ping_loop():
    """Background task to self-ping the public /health endpoint to prevent Render from idling out."""
    ping_url = os.getenv("KEEP_ALIVE_URL") or os.getenv("RENDER_EXTERNAL_URL") or os.getenv("BACKEND_URL")
    if not ping_url:
        logger.info("[Keep-Alive] No RENDER_EXTERNAL_URL or KEEP_ALIVE_URL configured. Self-ping inactive.")
        return

    health_url = f"{ping_url.rstrip('/')}/health"
    logger.info(f"[Keep-Alive] Background keep-alive service initiated for: {health_url}")

    # Wait 60s after startup to allow server initialization to complete
    await asyncio.sleep(60)

    while True:
        try:
            def _ping():
                req = urllib.request.Request(
                    health_url,
                    headers={"User-Agent": "Jersico-KeepAlive/1.0"}
                )
                with urllib.request.urlopen(req, timeout=25) as resp:
                    return resp.getcode()

            status_code = await asyncio.to_thread(_ping)
            logger.info(f"[Keep-Alive] Self-ping successful to {health_url} (HTTP {status_code})")
        except Exception as exc:
            logger.warning(f"[Keep-Alive] Ping notice: {exc}")

        # Sleep for 10 minutes (600s), well within Render's 15-minute inactivity timeout
        await asyncio.sleep(600)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Safe schema migration: ensure new columns and tables exist
    try:
        from app.db.database import engine, Base
        from sqlalchemy import text
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_email VARCHAR;"))
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal FLOAT;"))
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS bundle_discount FLOAT DEFAULT 0.0;"))
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_discount FLOAT DEFAULT 0.0;"))
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code VARCHAR;"))
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR DEFAULT 'prepaid';"))
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee FLOAT DEFAULT 0.0;"))
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status VARCHAR DEFAULT 'pending_call';"))
            conn.commit()
        # Automatically create any newly registered tables (coupons, coupon_usages, product_categories)
        Base.metadata.create_all(bind=engine)
        # Backfill existing single-category products into product_categories safely
        with engine.connect() as conn:
            conn.execute(text(
                "INSERT INTO product_categories (product_id, category_id) "
                "SELECT id, category_id FROM products "
                "WHERE category_id IS NOT NULL "
                "ON CONFLICT (product_id, category_id) DO NOTHING;"
            ))
            conn.commit()
    except Exception as exc:
        logger.warning(f"[DB Migration] Column verification notice: {exc}")

    # Startup: spawn the background keep-alive ping loop
    ping_task = asyncio.create_task(keep_alive_ping_loop())
    yield
    # Shutdown: cleanly cancel background task
    ping_task.cancel()
    try:
        await ping_task
    except asyncio.CancelledError:
        pass


description = """
Welcome to the JERSICO Football Jerseys E-commerce API! 🚀

This API provides a comprehensive set of functionalities for managing your football jersey platform:
- Products catalog with categorization and search
- Cash-on-Delivery (COD) Order placement & Order tracking lifecycle
- Shopping cart management
- Admin management for Inventory, Categories, and Orders
- JWT authentication with Role-based access control (User/Admin)
"""


app = FastAPI(
    description=description,
    title="JERSICO E-Commerce API",
    version="1.0.0",
    lifespan=lifespan,
    swagger_ui_parameters={
        "syntaxHighlight.theme": "monokai",
        "layout": "BaseLayout",
        "filter": True,
        "tryItOutEnabled": True,
        "onComplete": "Ok"
    },
)

# OWASP Recommended HTTP Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response

# Format FastAPI validation errors into a human-friendly string detail to prevent client crashes
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    readable_messages = []
    for err in errors:
        loc = err.get("loc", [])
        field = " -> ".join([str(l) for l in loc if l != "body"])
        msg = err.get("msg", "Invalid value")
        readable_messages.append(f"{field}: {msg}" if field else msg)

    summary = "; ".join(readable_messages) if readable_messages else "Invalid request data."
    return JSONResponse(
        status_code=422,
        content={
            "detail": summary,
            "errors": errors
        }
    )

# Global Unhandled Exception Handler (Prevents stack trace / database constraint leakage)
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please try again later."}
    )

# Restrict CORS to trusted origins
env_origins = os.getenv("ALLOWED_ORIGINS", "")
custom_origins = [o.strip() for o in env_origins.split(",") if o.strip()]

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://jersico.me",
    "https://www.jersico.me",
] + custom_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?|https://(.*\.)?jersico\.me|https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint for Datadog Synthetic Monitoring & Uptime Keep-Alive."""
    return {"status": "healthy", "service": "jersico-api"}

# Mount static files for jersey images (guaranteed local availability)
static_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static")
os.makedirs(os.path.join(static_dir, "jerseys"), exist_ok=True)
app.mount("/static", StaticFiles(directory=static_dir), name="static")


app.include_router(products.router)
app.include_router(categories.router)
app.include_router(orders.router)
app.include_router(coupons.router)
app.include_router(carts.router)
app.include_router(users.router)
app.include_router(accounts.router)
app.include_router(auth.router)
