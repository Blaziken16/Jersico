# ⚽ JERSICO — Football Jerseys E-Commerce Platform

<p align="center">
  <a href="https://jersico.me" target="_blank">
    <img src="https://img.shields.io/badge/Live_Site-https%3A%2F%2Fjersico.me-FF5722?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Demo" />
  </a>
  <img src="https://img.shields.io/badge/React-19.x-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-8.x-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/FastAPI-0.104+-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
</p>

<p align="center">
  🌐 <b>Live Production Store:</b> <a href="https://jersico.me" target="_blank"><b>https://jersico.me</b></a><br/>
  <b>A modern, high-performance e-commerce platform crafted exclusively for football kits and match-day jerseys.</b><br/>
  Featuring a 3D depth-perspective carousel, Google Verified authentication, real-time tag search, Cash on Delivery (COD) checkout, and an interactive 5-stage order tracking lifecycle.
</p>

---

## 🌟 Highlights & Key Features

* 🔐 **Google Verified Welcome Gate**: Exclusive `@gmail.com` sign-in with cryptographic signature verification and **"Remember Me"** persistent caching for seamless 1-click re-entry.
* 🌀 **3D Dynamic Perspective Hero**: Floating kits arranged in depth (`Center`, `Left`, `Right`, `Back`) with smooth cubic-bezier transitions, synchronized background color morphing, and giant editorial watermark typography.
* 🌓 **Adaptive Dark & Light Theme**: 1-click theme switcher in the navigation bar with automated system preference detection and `localStorage` persistence.
* 🔍 **Smart Multi-Field Search**: Real-time keyword matching across jersey titles, descriptions, manufacturers (*Nike, Adidas, Puma*), categories (*Club, Country*), and kit tags (*Home, Away, Third*).
* 🛍️ **Slide-Out Cart Drawer**: Fast slide-over panel with instant quantity controls, size variants (`S`, `M`, `L`, `XL`), price calculation in Indian Rupees (₹), and address validation.
* 📦 **Frictionless COD Checkout**: No complicated multi-step forms—place orders directly with Cash on Delivery in under 15 seconds.
* 🚚 **Live 5-Stage Order Tracking**: Look up active and past orders by phone number with a visual timeline tracker:
  $$\text{Placed} \longrightarrow \text{Confirmed} \longrightarrow \text{Shipped} \longrightarrow \text{Out for delivery} \longrightarrow \text{Delivered}$$

---

## 🛠️ Visual Tech Stack

| Layer | Technology | Key Capabilities |
| :--- | :--- | :--- |
| **Frontend Framework** | `React 19` + `Vite` | Ultra-fast HMR, component architecture, sub-millisecond bundling |
| **Styling & Design** | `Tailwind CSS v4` | Modern CSS engine, custom `@theme` typography, CSS variables |
| **Typography** | `Anton` & `Inter` | Bold sports editorial display headers + clean readable body text |
| **Icons** | `Lucide React` | Lightweight, scalable vector iconography |
| **Networking & HTTP** | `Axios` | Centralized API client, interceptors, error handling |
| **Backend API** | `FastAPI` (Python 3.11) | Asynchronous execution, OpenAPI validation, high throughput |
| **ORM & Migrations** | `SQLAlchemy 2.0` + `Alembic` | Relational data mapping, declarative models, schema versioning |
| **Validation** | `Pydantic v2` | Strict request/response serialization and schema enforcement |
| **Database** | `PostgreSQL 16` | ACID-compliant relational storage running via Docker |
| **Static Serving** | `Starlette StaticFiles` | High-speed serving of optimized WebP jersey kit assets |

---

## 🏗️ System Architecture & Data Flow

```mermaid
graph TD
    subgraph Client ["🖥️ Frontend (React 19 + Vite)"]
        Gate["🔐 Google Welcome Gate<br/>(Signature Verification)"]
        Hero["🌀 3D Hero Carousel<br/>(Dynamic Color Morphing)"]
        Search["🔍 Global Search Bar<br/>(Tag & Title Filter)"]
        Catalog["👕 Jersey Catalog<br/>(Size Selector S/M/L/XL)"]
        Cart["🛒 Slide-out Drawer Cart<br/>(Quantity & Subtotal)"]
        Track["📦 Order Tracking Modal<br/>(5-Stage Delivery Timeline)"]
    end

    subgraph Server ["⚡ Backend (FastAPI + Python 3.11)"]
        CORS["🌐 CORS Middleware"]
        Static["🖼️ Static Server (/static/jerseys/)"]
        ProdRouter["📦 /products/ API"]
        CatRouter["🏷️ /categories/ API"]
        OrderRouter["🚚 /orders/ API"]
    end

    subgraph Database ["🐘 PostgreSQL 16 (Docker)"]
        DB[(Jersey-Lelo_db)]
        T_Prod["products"]
        T_Cat["categories"]
        T_Ord["orders"]
        T_Items["order_items"]
    end

    Gate -->|Verified Google Identity| Hero
    Hero -->|Fetch Live Kits| ProdRouter
    Search -->|Query Title / Tags| ProdRouter
    Catalog -->|Category Filter| CatRouter
    Cart -->|Place COD Order| OrderRouter
    Track -->|Lookup by Phone| OrderRouter

    CORS --> ProdRouter
    CORS --> CatRouter
    CORS --> OrderRouter

    ProdRouter --> Static
    ProdRouter --> T_Prod
    CatRouter --> T_Cat
    OrderRouter --> T_Ord
    OrderRouter --> T_Items
```

---

## 📂 Project Scaffolding Structure

```text
Jersey-Lelo/
├── 📁 Ecommerce-Api/                 # 🐍 Python FastAPI Backend Engine
│   ├── 📁 alembic/                   # Database migration environment
│   ├── 📁 app/
│   │   ├── 📁 core/                  # Security configuration & settings
│   │   ├── 📁 db/                    # SQLAlchemy engine & sessionmaker
│   │   ├── 📁 models/                # Database entities (Product, Category, Order, OrderItem)
│   │   ├── 📁 routers/               # HTTP REST routes (/products, /categories, /orders, /auth)
│   │   ├── 📁 schemas/               # Pydantic v2 request & response schemas
│   │   ├── 📁 services/              # Business logic & database operations
│   │   └── main.py                   # FastAPI initialization & CORS configuration
│   ├── 📁 static/                    # 🖼️ High-res WebP kit images
│   │   └── 📁 jerseys/
│   ├── .env.example                  # Environment variable blueprint
│   ├── requirements.txt              # Python library dependencies
│   ├── run.py                        # Uvicorn server launcher
│   └── seed_db.py                    # Initial database populator (4 Seed Kits + Categories)
│
├── 📁 frontend/                      # ⚛️ React 19 + Vite Frontend Application
│   ├── 📁 src/
│   │   ├── 📁 components/
│   │   │   ├── CartDrawer.jsx        # Slide-over cart drawer with COD checkout form
│   │   │   ├── GoogleWelcomeGate.jsx # Google verified sign-in gate & session caching
│   │   │   ├── HeroCarousel.jsx      # 3D perspective rotating carousel with color transitions
│   │   │   ├── JerseyCard.jsx        # Product display card with size selector (S/M/L/XL)
│   │   │   ├── Navbar.jsx            # Sticky glass navigation, search bar & theme toggle
│   │   │   ├── OrdersModal.jsx       # Phone-based order lookup & 5-stage timeline tracker
│   │   │   ├── ShopSection.jsx       # Category filter chips & responsive catalog grid
│   │   │   └── Toast.jsx             # Non-intrusive floating toast notifications
│   │   ├── api.js                    # Centralized Axios client & API endpoints
│   │   ├── App.jsx                   # Root application state & router
│   │   ├── index.css                 # Tailwind CSS v4 directives & 3D carousel rules
│   │   └── main.jsx                  # React DOM mount point
│   ├── index.html                    # HTML entry point with Anton & Inter typography
│   ├── package.json                  # Node dependencies & build scripts
│   ├── tailwind.config.js            # Tailwind styling settings
│   └── vite.config.js                # Vite configuration with @tailwindcss/vite
│
├── .gitignore                        # Git exclusion rules (venv, node_modules, .env)
└── README.md                         # Project documentation
```

---

## 🚀 Quickstart & Setup Guide

### 📋 Prerequisites
* **Node.js**: `v18+` (Recommended: `v20` or `v24`)
* **Python**: `3.10+` (Recommended: `3.11`)
* **Docker**: Installed & running for PostgreSQL

---

### Step 1: Database Setup (PostgreSQL)

You can run PostgreSQL effortlessly via Docker:

```powershell
# Create & start PostgreSQL container
docker run --name ecommerce-postgres -e POSTGRES_USER=Admin -e POSTGRES_PASSWORD=Q1!w2@e3# -e POSTGRES_DB=Jersey-Lelo_db -p 5433:5432 -d postgres:16
```

*(If the container was created previously, simply run `docker start ecommerce-postgres`)*

---

### Step 2: Backend Setup (FastAPI)

1. Open a terminal in the root directory and set up the Python virtual environment:
   ```powershell
   cd Ecommerce-Api
   python -m venv venv
   .\venv\Scripts\activate
   ```

2. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```

3. Configure environment variables (create `.env`):
   ```env
   DB_USERNAME=Admin
   DB_PASSWORD=Q1!w2@e3#
   DB_HOSTNAME=localhost
   DB_PORT=5433
   DB_NAME=Jersey-Lelo_db
   SECRET_KEY=e83a4843b0fb319df6c21e64627d7398e8bf75eb5b23e20ec4e605d3c8c22784
   ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=60
   ```

4. Populate initial database kits and categories:
   ```powershell
   python seed_db.py
   ```

5. Launch the backend server:
   ```powershell
   python run.py
   ```
   > 🚀 **API running at**: `http://127.0.0.1:8000`  
   > 📖 **Interactive Swagger UI**: `http://127.0.0.1:8000/docs`

---

### Step 3: Frontend Setup (React + Vite)

1. Open a new terminal and navigate to `frontend`:
   ```powershell
   cd frontend
   npm install
   ```

2. Start the Vite development server:
   ```powershell
   npm run dev
   ```
   > ⚡ **Web App live at**: `http://127.0.0.1:5173`

---

## 📡 REST API Integration Overview

### 👕 Products API
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/products/` | Retrieve paginated products with search filter (`?search=...`) |
| `GET` | `/products/{id}` | Retrieve individual kit details by ID |
| `POST` | `/products/upload` | Upload high-resolution kit image file |

### 🏷️ Categories API
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/categories/` | Retrieve all product categories (*Club*, *Country*, etc.) |

### 🚚 Orders & Tracking API
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/orders/` | Place a Cash-on-Delivery (COD) order with items & sizes |
| `GET` | `/orders/my-orders?phone=...` | Look up all past orders by customer phone number |
| `GET` | `/orders/track/{order_id}` | Retrieve single order details and current stage |
| `PUT` | `/orders/{order_id}/cancel` | Cancel order before shipment |

---

## 🎨 Design System & Visual Palette

```css
/* Color Tokens */
--ink: #111111;    /* Primary typography & contrast elements */
--bg:  #ffffff;    /* Light mode canvas */
--mut: #666666;    /* Secondary subtitles & metadata */
--line:#e3e3e3;    /* Hairline borders & dividers */
--card:#f4f4f4;    /* Surface containers & card fills */

/* Hero Color Transitions */
Barcelona Home: #F4845F (Warm Coral)
Portugal Home:   #6BBF7A (Match Pitch Green)
Argentina Home:  #E882B4 (Rose Accent)
Real Madrid Away:#6EB5FF (Sky Cerulean)
```

---

<p align="center">
  <b>Built with ❤️ for football fans around the world.</b><br/>
  © JERSICO · Authentic Club & Country Kits · Cash on Delivery · Easy Tracking<br/>
  🌐 <a href="https://jersico.me" target="_blank"><b>https://jersico.me</b></a>
</p>
