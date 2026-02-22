# app/auth.py

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from jose import jwt
from datetime import datetime, timedelta
import hashlib

# Google verification
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

from app.database import SessionLocal
from app.models import User

router = APIRouter()

SECRET_KEY = "codebuddysecret"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

# 🔥 MUST MATCH REACT CLIENT ID EXACTLY
GOOGLE_CLIENT_ID = "1093576603313-sf1tc07kbaskqg1uel6kjr28v4mobq61.apps.googleusercontent.com"


# =========================
# Schemas
# =========================
class AuthInput(BaseModel):
    email: EmailStr
    password: str


class GoogleAuthInput(BaseModel):
    token: str


# =========================
# DB Dependency
# =========================
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# =========================
# Password Hash
# =========================
def hash_password(password: str):
    return hashlib.sha256(password.encode()).hexdigest()


def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


# =========================
# Register (Email)
# =========================
@router.post("/register")
def register(data: AuthInput, db: Session = Depends(get_db)):

    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=data.email,
        password=hash_password(data.password)
    )

    db.add(user)
    db.commit()

    return {"message": "User registered successfully"}


# =========================
# Login (Email)
# =========================
@router.post("/login")
def login(data: AuthInput, db: Session = Depends(get_db)):

    user = db.query(User).filter(User.email == data.email).first()

    if not user or user.password != hash_password(data.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    access_token = create_access_token({"sub": user.email})

    return {"access_token": access_token}


# =========================
# Google Login / Register
# =========================
@router.post("/google-auth")
def google_auth(data: GoogleAuthInput, db: Session = Depends(get_db)):

    try:
        # Verify Google token
        idinfo = id_token.verify_oauth2_token(
            data.token,
            google_requests.Request(),
            GOOGLE_CLIENT_ID
        )

        email = idinfo.get("email")

        if not email:
            raise HTTPException(status_code=400, detail="Email not found in Google token")

    except ValueError as e:
        # Token invalid / expired / audience mismatch
        print("Google verification failed:", e)
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
         print("Unexpected Google auth error:", e)
         raise HTTPException(status_code=500, detail=str(e))

    # Check if user exists
    user = db.query(User).filter(User.email == email).first()

    # If not, auto-create user
    if not user:
        user = User(email=email, password=None)
        db.add(user)
        db.commit()

    access_token = create_access_token({"sub": email})

    return {"access_token": access_token}