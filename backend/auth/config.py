# backend/auth/config.py
import os
from datetime import datetime, timedelta
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from supabase import create_client, Client
import httpx
import uuid

# Configuration directe depuis les variables d'environnement
SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

# Supabase - utilise les variables existantes dans votre .env
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")  # C'est votre clé anon
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# OAuth
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID")
GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")

# Create auth_settings object that utils.py is trying to import
class AuthSettings:
    def __init__(self):
        self.SECRET_KEY = SECRET_KEY
        self.ALGORITHM = ALGORITHM
        self.ACCESS_TOKEN_EXPIRE_MINUTES = ACCESS_TOKEN_EXPIRE_MINUTES
        self.SUPABASE_URL = SUPABASE_URL
        self.SUPABASE_KEY = SUPABASE_KEY
        self.GOOGLE_CLIENT_ID = GOOGLE_CLIENT_ID
        self.GOOGLE_CLIENT_SECRET = GOOGLE_CLIENT_SECRET
        self.GITHUB_CLIENT_ID = GITHUB_CLIENT_ID
        self.GITHUB_CLIENT_SECRET = GITHUB_CLIENT_SECRET
        self.FRONTEND_URL = FRONTEND_URL

# Create the instance that utils.py expects
auth_settings = AuthSettings()

# Validation de la configuration
if not SECRET_KEY:
    raise ValueError("JWT_SECRET_KEY is required")
if not SUPABASE_URL:
    raise ValueError("SUPABASE_URL is required")
if not SUPABASE_KEY:
    raise ValueError("SUPABASE_KEY is required")

print(f"✓ Auth config loaded successfully")
print(f"✓ Supabase URL: {SUPABASE_URL}")
print(f"✓ JWT Algorithm: {ALGORITHM}")
print(f"✓ Token expires in: {ACCESS_TOKEN_EXPIRE_MINUTES} minutes")