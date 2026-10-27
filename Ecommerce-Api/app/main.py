import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.routers import products, categories, carts, users, auth, accounts, orders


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
    allow_origin_regex=r"https://(.*\.)?jersico\.me|https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "refresh_token"],
)

@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint for Datadog Synthetic Monitoring & Uptime Keep-Alive."""
    return {"status": "healthy", "service": "jersico-api"}

# Mount static files for jersey images
static_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static")
if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")


app.include_router(products.router)
app.include_router(categories.router)
app.include_router(orders.router)
app.include_router(carts.router)
app.include_router(users.router)
app.include_router(accounts.router)
app.include_router(auth.router)
