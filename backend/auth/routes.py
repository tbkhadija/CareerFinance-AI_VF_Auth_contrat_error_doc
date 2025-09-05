from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from datetime import timedelta, datetime
from .models import User, UserCreate, UserLogin, Token, UserResponse
from .utils import verify_password, get_password_hash, create_access_token
from .database import user_db
from .dependencies import get_current_active_user
from .config import ACCESS_TOKEN_EXPIRE_MINUTES

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register", response_model=Token)
async def register(user_data: UserCreate):
    """Inscription d'un nouvel utilisateur"""
    
    # Vérifier si l'email existe déjà
    if user_db.check_email_exists(user_data.email):
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )
    
    # Vérifier si le nom d'utilisateur existe déjà
    if user_db.check_username_exists(user_data.username):
        raise HTTPException(
            status_code=400,
            detail="Username already taken"
        )
    
    # Hasher le mot de passe
    hashed_password = get_password_hash(user_data.password)
    
    # Créer un objet UserCreate modifié sans confirm_password et avec role
    user_data_for_db = UserCreate(
        username=user_data.username,
        email=user_data.email,
        password=user_data.password,  # Pas utilisé dans create_user
        confirm_password=user_data.password,  # Pas utilisé dans create_user
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        role="user",
    )
    
    # Créer l'utilisateur
    created_user = user_db.create_user(user_data_for_db, hashed_password)
    
    if not created_user:
        raise HTTPException(
            status_code=500,
            detail="Failed to create user"
        )
    user_db.update_last_login(created_user["id"])
    
    # Créer le token d'accès
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": created_user["email"]},
        expires_delta=access_token_expires
    )
    
    # Créer la réponse utilisateur
    user_response = UserResponse(
        id=created_user["id"],
        username=created_user["username"],
        email=created_user["email"],
        first_name=created_user.get("first_name"),
        last_name=created_user.get("last_name"),
        is_active=created_user["is_active"],
        role=created_user["role"],
        created_at=created_user["created_at"],
        total_analyses=created_user.get("total_analyses", 0),
        document_analyses_count=created_user.get("document_analyses_count", 0),
        salary_analyses_count=created_user.get("salary_analyses_count", 0),
        coaching_sessions_count=created_user.get("coaching_sessions_count", 0)
    )
    
    return Token(
        access_token=access_token, 
        token_type="bearer", 
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user_response
    )

@router.post("/login", response_model=Token)
async def login(login_data: UserLogin):
    """Connexion avec JSON"""
    
    user = user_db.get_user_by_email(login_data.email)
    
    if not user or not verify_password(login_data.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    if not user["is_active"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
    
    # Créer le token d'accès
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["email"]},
        expires_delta=access_token_expires
    )
    
    # Créer la réponse utilisateur
    user_response = UserResponse(
        id=user["id"],
        username=user["username"],
        email=user["email"],
        first_name=user.get("first_name"),
        last_name=user.get("last_name"),
        is_active=user["is_active"],
        role=user["role"],
        created_at=user["created_at"],
        total_analyses=user.get("total_analyses", 0),
        document_analyses_count=user.get("document_analyses_count", 0),
        salary_analyses_count=user.get("salary_analyses_count", 0),
        coaching_sessions_count=user.get("coaching_sessions_count", 0)
    )
    
    return Token(
        access_token=access_token, 
        token_type="bearer",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user_response
    )

@router.get("/me", response_model=UserResponse)
async def read_users_me(current_user: User = Depends(get_current_active_user)):
    """Récupérer les informations de l'utilisateur connecté"""
    return UserResponse(
        id=current_user.id,
        username=current_user.username,
        email=current_user.email,
        first_name=current_user.first_name,
        last_name=current_user.last_name,
        is_active=current_user.is_active,
        role=current_user.role,
        created_at=current_user.created_at,
        total_analyses=current_user.total_analyses,
        document_analyses_count=current_user.document_analyses_count,
        salary_analyses_count=current_user.salary_analyses_count,
        coaching_sessions_count=current_user.coaching_sessions_count
    )

@router.get("/check-username/{username}")
async def check_username(username: str):
    """Vérifier la disponibilité d'un nom d'utilisateur"""
    exists = user_db.check_username_exists(username)
    return {"available": not exists}

@router.get("/check-email/{email}")
async def check_email(email: str):
    """Vérifier si un email existe déjà"""
    exists = user_db.check_email_exists(email)
    return {"exists": exists}