from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from .config import SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES, pwd_context
import uuid

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_token(token: str, credentials_exception):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        from .models import TokenData
        token_data = TokenData(email=email)
        return token_data
    except JWTError:
        raise credentials_exception

def generate_username(email: str, first_name: str = None, last_name: str = None) -> str:
    """Générer un nom d'utilisateur unique basé sur l'email et le nom"""
    base_username = email.split('@')[0]
    if first_name and last_name:
        base_username = f"{first_name.lower()}.{last_name.lower()}"
    
    # Ajouter un suffixe aléatoire pour éviter les doublons
    return f"{base_username}_{str(uuid.uuid4())[:8]}"

def generate_verification_token(email: str) -> str:
    """Générer un token de vérification pour l'email"""
    data = {
        "sub": email,
        "type": "verification",
        "exp": datetime.utcnow() + timedelta(hours=24)  # Token valide 24h
    }
    return jwt.encode(data, SECRET_KEY, algorithm=ALGORITHM)