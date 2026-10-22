import os
from fastapi import FastAPI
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

# Enable CORS for React/Vite development server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
