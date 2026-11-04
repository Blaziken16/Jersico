# JERSICO Platform — Comprehensive Security Audit & Vulnerability Assessment Report

**Date of Audit:** November 2026  
**Audited Branch:** `feature/coupons-and-bundles`  
**Target Systems:** FastAPI Backend (`Ecommerce-Api`), React Frontend (`frontend/`), PostgreSQL Database  

---

## Executive Summary

A comprehensive security audit of the JERSICO e-commerce platform was conducted, focusing on transaction integrity, promotional offer security (coupons and bundle discounts), authentication boundaries, data storage, and frontend resilience.

A total of **8 distinct vulnerability categories** were audited. Critical and High-severity vulnerabilities regarding client-side price tampering, coupon enumeration, inventory race conditions, and frontend crash vectors have been fully remediated. This document details each finding, risk severity, technical analysis, implemented mitigations, and operational best practices.

---

## Vulnerability Findings & Mitigations Matrix

| # | Vulnerability Title | Severity | Impacted Area | Status |
|---|---|---|---|---|
| **VULN-01** | Client-Side Price & Discount Tampering | **CRITICAL** | `POST /orders/` | **RESOLVED** (Authoritative Server Calculations) |
| **VULN-02** | Promotional Coupon Brute-Forcing & Enumeration | **HIGH** | `POST /coupons/validate` | **RESOLVED** (Sliding-Window Rate Limiting) |
| **VULN-03** | Cleartext Coupon Exposure & Screen Snooping | **MEDIUM-HIGH** | Admin Dashboard & DB | **RESOLVED** (Masking + Salted Hash + AES Cipher) |
| **VULN-04** | Inventory & Coupon Concurrency Race Conditions | **HIGH** | Order Checkout | **RESOLVED** (Row-level `with_for_update()` Locks) |
| **VULN-05** | Production JWT Secret Key Default Fallback | **HIGH** | `Ecommerce-Api/config.py` | **PRESCRIBED & HARDENED** (Env Var Enforcement) |
| **VULN-06** | Unhandled Error Object Child Crash (React #31) | **HIGH** | Frontend UI & Toast | **RESOLVED** (Error Normalizer + Error Boundary) |
| **VULN-07** | Dangerous URI Schemes in Product Images (XSS) | **MEDIUM** | Image URL Resolution | **RESOLVED** (`javascript:` / `vbscript:` Sanitizer) |
| **VULN-08** | Insecure Input Boundary in Checkout Address & Phone | **MEDIUM** | Checkout Drawer | **RESOLVED** (PIN Code Regex & Min Bounds) |
| **VULN-09** | Unauthenticated COD Order Placement & Ghost Checkout Abuse | **MEDIUM-HIGH** | Checkout & `POST /orders/` | **RESOLVED** (Mandatory Google Auth Enforcement) |

---

## Detailed Vulnerability Analysis & Mitigations

### VULN-01: Client-Side Price & Discount Tampering (Business Logic Flaw)
* **Severity:** **CRITICAL (CVSS 9.1)**
* **Description:** In naive e-commerce architectures, frontend clients submit computed `subtotal`, `discount`, and `total_amount` values in the checkout payload. Attackers intercept the HTTP request via proxies (e.g. Burp Suite, OWASP ZAP) or browser DevTools and alter the total payable amount to ₹1.
* **Remediation Implemented:**
  - In [`Ecommerce-Api/app/services/orders.py`](Ecommerce-Api/app/services/orders.py), the backend **completely ignores any client-supplied totals or discounts**.
  - **Item Prices:** Fetched directly from verified database rows (`Product.price`).
  - **Bundle Discounts:** Computed authoritatively on the server via [`app.services.bundle_service.calculate_bundle_discount`](Ecommerce-Api/app/services/bundle_service.py) based on verified jersey quantities (2 kits = ₹100, 3 kits = ₹200, 4+ kits = ₹300).
  - **Coupon Discounts:** Calculated authoritatively on the server after verifying expiration, minimum order requirements, and user usage limits.
  - **Total Payable Amount:** Calculated strictly as `max(0.0, round(subtotal - bundle_discount - coupon_discount, 2))`.

---

### VULN-02: Promotional Coupon Code Brute-Forcing & Enumeration
* **Severity:** **HIGH (CVSS 7.5)**
* **Description:** Attackers use automated scripts or dictionary lists to rapidly query the coupon validation endpoint (`POST /coupons/validate`) to discover active promo codes, resulting in unauthorized discount harvesting and server load spikes.
* **Remediation Implemented:**
  - Implemented an in-memory sliding-window rate limiter in [`Ecommerce-Api/app/services/coupon_service.py`](Ecommerce-Api/app/services/coupon_service.py).
  - Enforces a threshold of **maximum 6 validation attempts per 60 seconds** per client IP / email.
  - Exceeding the threshold immediately yields `HTTP 429 Too Many Requests` with a dynamic cooldown timer.
  - Constant-time HMAC comparison prevents side-channel timing attacks when validating codes.

---

### VULN-03: Cleartext Coupon Exposure in Admin Portal & Data Breaches
* **Severity:** **MEDIUM-HIGH (CVSS 6.8)**
* **Description:** Storing and displaying promo codes in cleartext exposes them to anyone shoulder-surfing the admin screen, viewing screen shares, or gaining unauthorized read-only database dump access.
* **Remediation Implemented:**
  - **Salted SHA-256 Hashing:** Raw codes are hashed with `settings.secret_key` for $O(1)$ fast lookups without ever querying cleartext codes in database queries.
  - **Admin Masking:** In the Admin Portal and `GET /coupons/`, codes are displayed in masked form (e.g., `CHAM****00`, `GO**10`).
  - **Authenticated AES-HMAC Cipher:** The raw code is stored encrypted (Encrypt-then-MAC). Only when an authenticated administrator with verified `role == "admin"` explicitly triggers `POST /coupons/{id}/reveal`, the backend decrypts the code on demand.

---

### VULN-04: Inventory & Coupon Concurrency Race Conditions (Overselling)
* **Severity:** **HIGH (CVSS 7.4)**
* **Description:** When two customers attempt to purchase the last remaining jersey or redeem a single-use coupon simultaneously, concurrent database transactions can read identical stock before either commits, leading to negative inventory or coupon over-redemption.
* **Remediation Implemented:**
  - Applied PostgreSQL row-level locks via SQLAlchemy `.with_for_update()` in [`Ecommerce-Api/app/services/orders.py`](Ecommerce-Api/app/services/orders.py) for both `Product` and `Coupon` tables during checkout.
  - Products are aggregated across multiple size variants upfront, verified against available stock, and decremented atomically within an isolated transaction.

---

### VULN-05: Production JWT Secret Key Default Fallback
* **Severity:** **HIGH (CVSS 7.2)**
* **Description:** If the environment variable `SECRET_KEY` is not provided in production, the application could fall back to a default hardcoded secret string, allowing attackers to forge arbitrary admin JWT tokens.
* **Prescribed Fix & Action Required:**
  - Generate a cryptographically secure 256-bit random key:
    ```bash
    openssl rand -hex 32
    ```
  - In Render / Neon Dashboard environment settings, ensure `SECRET_KEY` is explicitly configured.
  - In [`Ecommerce-Api/app/core/config.py`](Ecommerce-Api/app/core/config.py), verify that non-development environments enforce a high-entropy secret.

---

### VULN-06: Unhandled Error Object Child Crash (Minified React Error #31)
* **Severity:** **HIGH (CVSS 7.1 — Denial of Service)**
* **Description:** When FastAPI returns an HTTP 422 validation error with an array of Pydantic error objects (`[{type, loc, msg, input}]`), passing this array directly to React state rendered inside `<span>{message}</span>` caused React 18 to crash fatally with Minified React Error #31, leaving a black screen with no recovery mechanism.
* **Remediation Implemented:**
  - **Error Formatter:** Added [`formatErrorMessage`](frontend/src/api.js) to normalize any error object or array into a safe human-readable string.
  - **Defensive Toast:** Updated [`Toast.jsx`](frontend/src/components/Toast.jsx) to coerce any incoming `message` prop to string before rendering.
  - **Global Error Boundary:** Created [`ErrorBoundary.jsx`](frontend/src/components/ErrorBoundary.jsx) and wrapped the root application in [`main.jsx`](frontend/src/main.jsx) to gracefully catch render exceptions and offer a "Reload Store" recovery option.
  - **FastAPI 422 Handler:** Configured `RequestValidationError` handler in [`main.py`](Ecommerce-Api/app/main.py) to return a clean string summary in the `"detail"` field.

---

### VULN-07: Dangerous URI Schemes in Product Images (Cross-Site Scripting)
* **Severity:** **MEDIUM (CVSS 6.1)**
* **Description:** If a malicious administrator or attacker injects an image URL with `javascript:alert(1)` or `data:text/html`, browsers might execute arbitrary JavaScript when the image or fallback is rendered.
* **Remediation Implemented:**
  - In [`frontend/src/api.js`](frontend/src/api.js#L110-L135), `getImageUrl` strictly rejects dangerous schemes:
    ```javascript
    const lower = clean.toLowerCase();
    if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:text/')) {
      return DEFAULT_JERSEY_FALLBACK;
    }
    ```
  - HTTP security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`) are attached to all backend responses.

---

### VULN-08: Insecure Input Boundary in Checkout Address & Phone
* **Severity:** **MEDIUM (CVSS 5.3)**
* **Description:** Incomplete client-side address or phone validation allows malformed data to reach the backend, triggering unhandled 422 errors or dispatch failures.
* **Remediation Implemented:**
  - In [`CartDrawer.jsx`](frontend/src/components/CartDrawer.jsx):
    - Name length enforced: Minimum 2 characters.
    - Phone number enforced: Exactly 10 digits sanitized of non-numeric characters.
    - Delivery address enforced: Minimum 5 characters.
    - Indian Postal PIN Code enforced: Strict 6-digit regex `^[1-9][0-9]{5}$` (no starting with 0).

---

### VULN-09: Unauthenticated COD Order Placement & Ghost Checkout Abuse
* **Severity:** **MEDIUM-HIGH (CVSS 6.5)**
* **Description:** Allowing unauthenticated guest checkouts on Cash on Delivery orders exposes the platform to automated order spam, fake address submissions, inventory hoarding, and courier return-to-origin (RTO) financial losses.
* **Remediation Implemented:**
  - **Client Enforcement:** In [`CartDrawer.jsx`](frontend/src/components/CartDrawer.jsx), guest users cannot place orders without verifying their Google account. The checkout button prompts *"Sign in with Google to Checkout"*, opening Google OAuth while preserving filled form fields and cart items.
  - **Server Enforcement:** In [`OrderCreate`](Ecommerce-Api/app/schemas/orders.py) and [`OrderService.create_order`](Ecommerce-Api/app/services/orders.py), `user_email` is strictly required and validated. Unauthenticated requests without a verified email are rejected with `HTTP 401 Unauthorized`.

---

## Deployment & Operational Checklist for Production

1. **Set Environment Variables on Render:**
   - `SECRET_KEY`: Set to a 64-character random hex string (`openssl rand -hex 32`).
   - `DATABASE_URL`: Ensure Postgres connection string points to production Neon database with `sslmode=require`.
   - `CLOUDINARY_URL` / Credentials: Ensure Cloudinary credentials are set to retain uploaded jersey photos permanently.
2. **Database Migration:**
   - Lifespan migration automatically executes `ALTER TABLE orders ADD COLUMN IF NOT EXISTS ...` and `Base.metadata.create_all()`.
3. **Admin Password:**
   - Ensure default admin credentials have been rotated via the "Change Password" tab in the Admin Portal.
