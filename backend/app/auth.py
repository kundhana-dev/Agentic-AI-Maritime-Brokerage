

import hashlib
import secrets
import hmac
import sqlite3

from fastapi import APIRouter, HTTPException
from app.database import get_connection
from app.models import RegisterRequest, LoginRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        600000
    ).hex()

    return f"{salt}${password_hash}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, original_hash = stored_hash.split("$")

        new_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            600000
        ).hex()

        return hmac.compare_digest(new_hash, original_hash)

    except (ValueError, AttributeError):
        return False


@router.post("/register")
def register_user(request: RegisterRequest):
    connection = get_connection()

    try:
        connection.execute(
            """
            INSERT INTO users
            (name, country, phone, email, password_hash, role)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                request.name.strip(),
                request.country.strip(),
                request.phone.strip(),
                request.email.strip().lower(),
                hash_password(request.password),
                "customer"
            )
        )
        connection.commit()

        user = connection.execute(
            "SELECT id, name, country, phone, email, role FROM users WHERE email = ?",
            (request.email.strip().lower(),)
        ).fetchone()

        return {
            "message": "Registration successful",
            "user": dict(user)
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    finally:
        connection.close()


@router.post("/login")
def login_user(request: LoginRequest):
    connection = get_connection()

    try:
        user = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (request.email.strip().lower(),)
        ).fetchone()

        if not user or not verify_password(
            request.password, user["password_hash"]
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        return {
            "message": "Login successful",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "country": user["country"],
                "phone": user["phone"],
                "email": user["email"],
                "role": user["role"]
            }
        }

    finally:
        connection.close()
