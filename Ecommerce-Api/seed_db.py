import os
import sys

# Ensure app can be imported
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.db.database import SessionLocal, engine, Base
from app.models.models import User, Category, Product, Order, OrderItem
from app.core.security import get_password_hash


def seed():
    print("Ensuring database tables exist...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # 1. Seed Admin User
        admin_user = db.query(User).filter(User.username == "admin").first()
        if not admin_user:
            admin_user = User(
                username="admin",
                email="admin@jersico.com",
                password=get_password_hash("admin123"),
                full_name="JERSICO Administrator",
                role="admin",
                is_active=True
            )
            db.add(admin_user)
            db.commit()
            db.refresh(admin_user)
            print("Created default admin user: admin / admin123")
        else:
            print("Admin user already exists.")

        # 2. Seed Categories
        cat_names = ["Club", "Country"]
        cats = {}
        for name in cat_names:
            category = db.query(Category).filter(Category.name == name).first()
            if not category:
                category = Category(name=name)
                db.add(category)
                db.commit()
                db.refresh(category)
                print(f"Created category: {name}")
            cats[name] = category

        # 3. Seed Products (4 Seed Kits from HTML)
        seed_kits = [
            {
                "title": "FC Barcelona Home",
                "cat": "Club",
                "price": 3499,
                "brand": "Nike",
                "desc": "Authentic FC Barcelona Home Kit. Premium breathable fabric with iconic Blaugrana stripes.",
                "img": "/static/jerseys/seed1.webp",
                "images": ["/static/jerseys/seed1.webp", "/static/jerseys/seed2.webp", "/static/jerseys/seed3.webp"],
                "rating": 4.9,
                "stock": 50
            },
            {
                "title": "Portugal Home",
                "cat": "Country",
                "price": 2999,
                "brand": "Nike",
                "desc": "Official Portugal National Team Home Kit. High-performance match jersey with national crest.",
                "img": "/static/jerseys/seed2.webp",
                "images": ["/static/jerseys/seed2.webp", "/static/jerseys/seed1.webp", "/static/jerseys/seed4.webp"],
                "rating": 4.8,
                "stock": 45
            },
            {
                "title": "Argentina Home",
                "cat": "Country",
                "price": 3299,
                "brand": "Adidas",
                "desc": "World Champions Argentina 3-Star Home Jersey. Iconic sky blue and white stripes with gold detailing.",
                "img": "/static/jerseys/seed3.webp",
                "images": ["/static/jerseys/seed3.webp", "/static/jerseys/seed4.webp", "/static/jerseys/seed1.webp"],
                "rating": 5.0,
                "stock": 60
            },
            {
                "title": "Real Madrid Away",
                "cat": "Club",
                "price": 3499,
                "brand": "Adidas",
                "desc": "Real Madrid Away Kit. Sleek styling, AEROREADY fabric, and embroidered club crest.",
                "img": "/static/jerseys/seed4.webp",
                "images": ["/static/jerseys/seed4.webp", "/static/jerseys/seed3.webp", "/static/jerseys/seed2.webp"],
                "rating": 4.9,
                "stock": 40
            },
            {
                "title": "Manchester United Home",
                "cat": "Club",
                "price": 3599,
                "brand": "Adidas",
                "desc": "Authentic Manchester United Home Kit with iconic Red Devils crest, crisp collar detailing, and AEROREADY fabric.",
                "img": "/static/jerseys/seed1.webp",
                "images": ["/static/jerseys/seed1.webp", "/static/jerseys/seed4.webp", "/static/jerseys/seed3.webp"],
                "rating": 4.9,
                "stock": 45
            }
        ]

        for kit in seed_kits:
            prod = db.query(Product).filter(Product.title == kit["title"]).first()
            if not prod:
                category = cats[kit["cat"]]
                prod = Product(
                    title=kit["title"],
                    description=kit["desc"],
                    price=kit["price"],
                    discount_percentage=0.0,
                    rating=kit["rating"],
                    stock=kit["stock"],
                    brand=kit["brand"],
                    thumbnail=kit["img"],
                    images=kit.get("images", [kit["img"]]),
                    is_published=True,
                    category_id=category.id
                )
                db.add(prod)
                print(f"Created product: {kit['title']} (INR {kit['price']})")
            else:
                if kit.get("images") and (not prod.images or len(prod.images) <= 1):
                    prod.images = kit["images"]
                    prod.thumbnail = kit["img"]
        
        db.commit()
        print("Database seeding completed successfully!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
