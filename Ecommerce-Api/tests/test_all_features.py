import unittest
import json
import urllib.request
import urllib.error
import urllib.parse
import os
import time
from jose import jwt

BASE_URL = "http://127.0.0.1:8000"


def make_request(path, method="GET", data=None, headers=None):
    url = f"{BASE_URL}{path}"
    req_headers = headers.copy() if headers else {}
    req_data = None
    if data is not None:
        if isinstance(data, dict):
            req_data = json.dumps(data).encode("utf-8")
            req_headers["Content-Type"] = "application/json"
        elif isinstance(data, (str, bytes)):
            req_data = data.encode("utf-8") if isinstance(data, str) else data

    req = urllib.request.Request(url, data=req_data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            code = resp.getcode()
            body = resp.read().decode("utf-8", errors="replace")
            try:
                parsed = json.loads(body)
            except Exception:
                parsed = body
            return code, parsed, dict(resp.info())
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(body)
        except Exception:
            parsed = body
        return e.code, parsed, dict(e.headers)
    except Exception as e:
        return 0, str(e), {}


class JersicoTestSuite(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # 1. Obtain admin token
        login_data = urllib.parse.urlencode({"username": "admin", "password": "admin123"}).encode("utf-8")
        code, body, _ = make_request("/auth/login", "POST", login_data, {"Content-Type": "application/x-www-form-urlencoded"})
        assert code == 200, f"Admin login failed: {body}"
        cls.admin_token = body["access_token"]
        cls.admin_refresh = body["refresh_token"]
        cls.admin_headers = {"Authorization": f"Bearer {cls.admin_token}"}

        # 2. Register / login a standard test user
        cls.unique_suffix = str(int(time.time()))[-6:]
        cls.test_username = f"testuser_{cls.unique_suffix}"
        cls.test_email = f"user_{cls.unique_suffix}@example.com"
        cls.test_password = "SecurePassword123!"

        code, reg_body, _ = make_request("/auth/signup", "POST", {
            "full_name": "Test Customer",
            "username": cls.test_username,
            "email": cls.test_email,
            "password": cls.test_password
        })
        assert code == 200, f"User registration failed: {reg_body}"

        user_login = urllib.parse.urlencode({"username": cls.test_username, "password": cls.test_password}).encode("utf-8")
        code, u_body, _ = make_request("/auth/login", "POST", user_login, {"Content-Type": "application/x-www-form-urlencoded"})
        assert code == 200, f"User login failed: {u_body}"
        cls.user_token = u_body["access_token"]
        cls.user_refresh = u_body["refresh_token"]
        cls.user_headers = {"Authorization": f"Bearer {cls.user_token}"}

    # 1. Docs
    def test_01_docs_endpoint(self):
        code, body, _ = make_request("/docs", "GET")
        self.assertEqual(code, 200)

    # 2. Registration Security (No password hash returned)
    def test_02_registration_password_hash_not_exposed(self):
        unique = str(int(time.time() * 1000))[-6:]
        code, body, _ = make_request("/auth/signup", "POST", {
            "full_name": "Audit Sample",
            "username": f"probe_{unique}",
            "email": f"probe_{unique}@example.com",
            "password": "Password123!"
        })
        self.assertEqual(code, 200)
        user_data = body.get("data", {})
        self.assertNotIn("password", user_data, "Password hash must not be returned in registration response!")

    # 3. Authentication: Invalid Login
    def test_03_login_invalid_credentials(self):
        bad_login = urllib.parse.urlencode({"username": "admin", "password": "WrongPassword999"}).encode("utf-8")
        code, body, _ = make_request("/auth/login", "POST", bad_login, {"Content-Type": "application/x-www-form-urlencoded"})
        self.assertEqual(code, 403)

    # 4. Refresh Token Expiry
    def test_04_refresh_token_contains_expiry(self):
        claims = jwt.get_unverified_claims(self.admin_refresh)
        self.assertIn("exp", claims, "Refresh token must include expiration claim ('exp')")
        self.assertGreater(claims["exp"], time.time(), "Refresh token expiration must be in the future")

    # 5. Account Profile & Mass Assignment Protection
    def test_05_account_profile_endpoints(self):
        # GET /me/
        code, body, _ = make_request("/me/", "GET", headers=self.user_headers)
        self.assertEqual(code, 200)
        self.assertEqual(body.get("data", {}).get("username"), self.test_username)

        # PUT /me/ with role injection attempt
        code, body, _ = make_request("/me/", "PUT", {
            "username": self.test_username,
            "email": self.test_email,
            "full_name": "Updated Customer Name",
            "role": "admin"  # Mass assignment probe
        }, headers=self.user_headers)
        self.assertEqual(code, 200)
        # Verify role did NOT escalate to admin
        self.assertEqual(body.get("data", {}).get("role"), "user", "Role must not be escalated via /me/ update!")

    # 6. Unauthenticated Profile Blocked
    def test_06_unauthenticated_profile_blocked(self):
        code, _, _ = make_request("/me/", "GET")
        self.assertIn(code, (401, 403))

    # 7. Products Public Listing & Search
    def test_07_products_public_listing_and_search(self):
        code, body, _ = make_request("/products/?page=1&limit=5", "GET")
        self.assertEqual(code, 200)
        self.assertIn("data", body)
        self.assertGreater(len(body["data"]), 0)

        # Search query
        code, search_body, _ = make_request("/products/?search=Barcelona", "GET")
        self.assertEqual(code, 200)
        for prod in search_body.get("data", []):
            self.assertIn("barcelona", prod["title"].lower())

    # 8. Product by ID
    def test_08_product_by_id(self):
        code, body, _ = make_request("/products/1", "GET")
        self.assertEqual(code, 200)
        self.assertEqual(body.get("data", {}).get("id"), 1)

        code_404, _, _ = make_request("/products/999999", "GET")
        self.assertEqual(code_404, 404)

    # 9. Product Image Upload Security
    def test_09_image_upload_security(self):
        # 1. Unauthenticated upload blocked
        boundary = "----WebKitFormBoundarySecureTest"
        multipart = (
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="file"; filename="test.webp"\r\n'
            f"Content-Type: image/webp\r\n\r\n"
            "RIFFdummydataWEBPVP8 "
            f"\r\n--{boundary}--\r\n"
        ).encode("utf-8")

        code, _, _ = make_request("/products/upload", "POST", multipart, {
            "Content-Type": f"multipart/form-data; boundary={boundary}"
        })
        self.assertIn(code, (401, 403), "Unauthenticated upload must be rejected!")

        # 2. Non-admin user blocked
        code, _, _ = make_request("/products/upload", "POST", multipart, {
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            **self.user_headers
        })
        self.assertEqual(code, 403, "Non-admin user upload must return 403 Forbidden!")

        # 3. Bad extension blocked for admin
        bad_multipart = (
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="file"; filename="exploit.svg"\r\n'
            f"Content-Type: image/svg+xml\r\n\r\n"
            "<svg><script>alert(1)</script></svg>"
            f"\r\n--{boundary}--\r\n"
        ).encode("utf-8")
        code, _, _ = make_request("/products/upload", "POST", bad_multipart, {
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            **self.admin_headers
        })
        self.assertEqual(code, 400, "Invalid file extension (SVG/HTML) must be rejected with 400 Bad Request!")

    # 10. Categories Listing & Admin Protection
    def test_10_categories_endpoints(self):
        code, body, _ = make_request("/categories/", "GET")
        self.assertEqual(code, 200)
        self.assertGreater(len(body.get("data", [])), 0)

        # Unauthenticated create category blocked
        code, _, _ = make_request("/categories/", "POST", {"name": "Test Category Probe"})
        self.assertIn(code, (401, 403))

    # 11. Guest Order Placement (Atomic sequence check)
    def test_11_order_creation_atomic_sequence(self):
        code, body, _ = make_request("/orders/", "POST", {
            "customer_name": "Unit Tester",
            "phone": "9876543210",
            "address": "456 Greenfield Road, Sector 12",
            "items": [{"product_id": 2, "size": "L", "quantity": 1}]
        })
        self.assertEqual(code, 201)
        order_id = body.get("data", {}).get("id")
        self.assertTrue(order_id.startswith("JC"), f"Order ID should start with JC, got {order_id}")

    # 12. Order Stock Validation & Overselling Prevention
    def test_12_order_stock_validation(self):
        # Layer 1: Schema bounds validation (quantity > 50 rejected with 422)
        code_schema, _, _ = make_request("/orders/", "POST", {
            "customer_name": "Overselling Tester",
            "phone": "9876543210",
            "address": "789 Stock Boulevard",
            "items": [{"product_id": 4, "size": "M", "quantity": 999999}]
        })
        self.assertEqual(code_schema, 422, "Excessive batch quantity > 50 must be rejected by schema with 422!")

        # Layer 2: Real inventory stock validation (quantity 49 exceeds stock 40)
        code_stock, body, _ = make_request("/orders/", "POST", {
            "customer_name": "Overselling Tester",
            "phone": "9876543210",
            "address": "789 Stock Boulevard",
            "items": [{"product_id": 4, "size": "M", "quantity": 49}]
        })
        self.assertEqual(code_stock, 400, "Ordering quantity exceeding database stock must return 400 Bad Request!")
        self.assertIn("insufficient stock", body.get("detail", "").lower())

    # 13. Order Tracking (Single order)
    def test_13_order_tracking(self):
        # Create an order to track
        code, create_res, _ = make_request("/orders/", "POST", {
            "customer_name": "Tracking Tester",
            "phone": "9123456780",
            "address": "101 Track Way",
            "items": [{"product_id": 3, "size": "S", "quantity": 1}]
        })
        self.assertEqual(code, 201)
        order_id = create_res["data"]["id"]

        code, track_res, _ = make_request(f"/orders/track/{order_id}", "GET")
        self.assertEqual(code, 200)
        self.assertEqual(track_res.get("data", {}).get("id"), order_id)

    # 14. Orders by Phone Lookup
    def test_14_orders_lookup_by_phone(self):
        code, body, _ = make_request("/orders/my-orders?phone=9123456780", "GET")
        self.assertEqual(code, 200)
        self.assertGreater(len(body.get("data", [])), 0)

    # 15. Order Cancellation IDOR / Phone Verification
    def test_15_order_cancellation_security(self):
        # Create an order with specific phone
        test_phone = "9988776655"
        code, create_res, _ = make_request("/orders/", "POST", {
            "customer_name": "Cancel Target Customer",
            "phone": test_phone,
            "address": "202 Cancellation Road",
            "items": [{"product_id": 3, "size": "M", "quantity": 1}]
        })
        self.assertEqual(code, 201)
        target_id = create_res["data"]["id"]

        # 1. Unauthenticated cancel with NO phone -> Must fail with 403
        code, _, _ = make_request(f"/orders/{target_id}/cancel", "PUT")
        self.assertEqual(code, 403, "Cancelling without phone verification must return 403 Forbidden!")

        # 2. Cancel with WRONG phone -> Must fail with 403
        code, _, _ = make_request(f"/orders/{target_id}/cancel?phone=1111111111", "PUT")
        self.assertEqual(code, 403, "Cancelling with mismatched phone must return 403 Forbidden!")

        # 3. Cancel with MATCHING phone -> Must succeed with 200
        code, cancel_res, _ = make_request(f"/orders/{target_id}/cancel?phone={test_phone}", "PUT")
        self.assertEqual(code, 200, "Cancelling with matching phone should succeed!")
        self.assertEqual(cancel_res.get("data", {}).get("status"), "Cancelled")

    # 16. Admin Orders List & Stats (BFLA)
    def test_16_admin_orders_stats_and_list(self):
        # Standard user blocked
        code, _, _ = make_request("/orders/stats", "GET", headers=self.user_headers)
        self.assertEqual(code, 403)

        code, _, _ = make_request("/orders/", "GET", headers=self.user_headers)
        self.assertEqual(code, 403)

        # Admin user allowed
        code, body, _ = make_request("/orders/stats", "GET", headers=self.admin_headers)
        self.assertEqual(code, 200)
        self.assertIn("total_orders", body)
        self.assertIn("total_revenue", body)

    # 17. Users List Admin Protection & No Password Hash Exposure
    def test_17_users_list_admin_security(self):
        # Non-admin blocked
        code, _, _ = make_request("/users/", "GET", headers=self.user_headers)
        self.assertEqual(code, 403)

        # Admin allowed and no password hashes
        code, body, _ = make_request("/users/", "GET", headers=self.admin_headers)
        self.assertEqual(code, 200)
        users = body.get("data", [])
        self.assertGreater(len(users), 0)
        for u in users:
            self.assertNotIn("password", u, "User password hash must not appear in admin user list!")

    # 18. Shopping Cart CRUD & Isolation
    def test_18_carts_crud_and_isolation(self):
        # Create cart
        code, cart_body, _ = make_request("/carts/", "POST", {
            "cart_items": [{"product_id": 1, "quantity": 2}]
        }, headers=self.user_headers)
        self.assertEqual(code, 201)
        cart_id = cart_body["data"]["id"]

        # Get my carts
        code, my_carts, _ = make_request("/carts/", "GET", headers=self.user_headers)
        self.assertEqual(code, 200)
        self.assertTrue(any(c["id"] == cart_id for c in my_carts.get("data", [])))

        # Delete cart
        code, del_res, _ = make_request(f"/carts/{cart_id}", "DELETE", headers=self.user_headers)
        self.assertEqual(code, 200)

    # 19. CORS Origin Restriction
    def test_19_cors_restrictions(self):
        code, _, cors_headers = make_request("/products/", "OPTIONS", headers={"Origin": "https://attacker-origin.com"})
        origin = cors_headers.get("access-control-allow-origin") or cors_headers.get("Access-Control-Allow-Origin")
        self.assertNotEqual(origin, "*", "CORS allow-origin must not be wildcard!")
        self.assertNotEqual(origin, "https://attacker-origin.com", "Untrusted origin must not be allowed!")

    # 20. JWT Secret Key Entropy
    def test_20_secret_key_entropy(self):
        with open("C:/Users/BullShit/OneDrive/Desktop/Jersey-Lelo/Ecommerce-Api/.env", "r") as f:
            content = f.read()
        self.assertNotIn("e83a4843b0fb319df6c21e64627d7398e8bf75eb5b23e20ec4e605d3c8c22784", content,
                         "Default sample secret key must not be used!")


if __name__ == "__main__":
    unittest.main()
