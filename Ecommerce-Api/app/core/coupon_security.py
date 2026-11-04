import base64
import hashlib
import hmac
import os
from app.core.config import settings


def hash_coupon_code(code: str) -> str:
    """Computes a cryptographically salted SHA-256 hash of a normalized coupon code."""
    normalized = code.strip().upper()
    salt = settings.secret_key
    return hashlib.sha256(f"{normalized}:{salt}".encode("utf-8")).hexdigest()


def mask_coupon_code(code: str) -> str:
    """
    Returns a masked version of the coupon code for safe display in Admin portal.
    Prevents shoulder-surfing and unauthorized copying while keeping identification easy.
    Examples:
      'SUMMER50' -> 'SU****50'
      'GOAT10'   -> 'GO**10'
      'CODE'     -> 'C**E'
    """
    normalized = code.strip().upper()
    n = len(normalized)
    if n <= 3:
        return normalized[0] + ("*" * (n - 1))
    elif n <= 5:
        return normalized[0] + ("*" * (n - 2)) + normalized[-1]
    else:
        prefix = normalized[:2]
        suffix = normalized[-2:]
        return f"{prefix}{'*' * (n - 4)}{suffix}"


def encrypt_coupon_code(code: str) -> str:
    """
    Encrypts the plaintext coupon code using an authenticated HMAC-SHA256 stream cipher (Encrypt-then-MAC).
    The ciphertext can only be decrypted with the server's master secret key.
    """
    normalized = code.strip().upper()
    secret_key = settings.secret_key
    iv = os.urandom(16)

    # Derive separate encryption and authentication keys using domain separation
    cipher_key = hashlib.sha256((secret_key + ":coupon_enc").encode("utf-8")).digest()
    mac_key = hashlib.sha256((secret_key + ":coupon_mac").encode("utf-8")).digest()

    keystream = hashlib.sha256(cipher_key + iv).digest()
    code_bytes = normalized.encode("utf-8")
    ciphertext = bytes(b ^ keystream[i % len(keystream)] for i, b in enumerate(code_bytes))

    # Compute 16-byte HMAC integrity tag
    mac = hmac.new(mac_key, iv + ciphertext, hashlib.sha256).digest()[:16]

    # Pack format: IV (16 bytes) + MAC (16 bytes) + Ciphertext
    payload = iv + mac + ciphertext
    return base64.urlsafe_b64encode(payload).decode("utf-8")


def decrypt_coupon_code(encrypted_str: str) -> str:
    """
    Decrypts and authenticates a previously encrypted coupon code.
    Raises ValueError if the ciphertext has been modified or tampered with.
    """
    secret_key = settings.secret_key
    try:
        payload = base64.urlsafe_b64decode(encrypted_str.encode("utf-8"))
        if len(payload) < 33:  # 16 IV + 16 MAC + at least 1 byte ciphertext
            raise ValueError("Invalid ciphertext length")

        iv = payload[:16]
        mac = payload[16:32]
        ciphertext = payload[32:]

        cipher_key = hashlib.sha256((secret_key + ":coupon_enc").encode("utf-8")).digest()
        mac_key = hashlib.sha256((secret_key + ":coupon_mac").encode("utf-8")).digest()

        # Constant-time comparison to prevent timing attacks
        expected_mac = hmac.new(mac_key, iv + ciphertext, hashlib.sha256).digest()[:16]
        if not hmac.compare_digest(mac, expected_mac):
            raise ValueError("Integrity verification failed: coupon data tampered")

        keystream = hashlib.sha256(cipher_key + iv).digest()
        plain_bytes = bytes(b ^ keystream[i % len(keystream)] for i, b in enumerate(ciphertext))
        return plain_bytes.decode("utf-8")
    except Exception as exc:
        raise ValueError(f"Coupon decryption failed: {exc}")
