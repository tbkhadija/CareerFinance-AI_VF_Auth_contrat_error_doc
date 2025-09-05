from pydantic import BaseModel, EmailStr, field_validator, model_validator
from typing import Optional
from datetime import datetime

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    confirm_password: str  # Nouveau champ ajouté
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[str] = "user"
    
    @field_validator('password')
    @classmethod
    def password_strength(cls, v):
        """Validation optionnelle de la force du mot de passe"""
        if len(v) < 8:
            raise ValueError('Le mot de passe doit contenir au moins 8 caractères')
        return v
    
    @model_validator(mode='after')
    def passwords_match(self):
        """Valider que password et confirm_password correspondent"""
        if self.password != self.confirm_password:
            raise ValueError('Les mots de passe ne correspondent pas')
        return self

class UserLogin(BaseModel):
    """Modèle pour la connexion utilisateur"""
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    """Modèle pour mettre à jour un utilisateur"""
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    is_active: Optional[bool] = None
    role: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    is_active: bool
    role: str
    created_at: datetime
    total_analyses: int = 0
    document_analyses_count: int = 0
    salary_analyses_count: int = 0
    coaching_sessions_count: int = 0

    class Config:
        from_attributes = True

class User(BaseModel):
    """Modèle utilisateur complet"""
    id: Optional[int] = None
    username: str
    email: str
    password: Optional[str] = None  # Optionnel pour éviter d'exposer le mot de passe
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    is_active: bool = True
    role: str = "user"
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    total_analyses: int = 0
    document_analyses_count: int = 0
    salary_analyses_count: int = 0
    coaching_sessions_count: int = 0

    class Config:
        from_attributes = True

class Token(BaseModel):
    """Modèle de token d'accès"""
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse

class TokenData(BaseModel):
    """Données du token"""
    email: Optional[str] = None

class RefreshToken(BaseModel):
    """Modèle pour le refresh token"""
    refresh_token: str

class MessageResponse(BaseModel):
    """Réponse générique avec message"""
    message: str
    success: bool = True

class ErrorResponse(BaseModel):
    """Réponse d'erreur"""
    detail: str
    success: bool = False

# Modèles OAuth (optionnels)
class GoogleAuthRequest(BaseModel):
    """Requête d'authentification Google"""
    code: str
    redirect_uri: str

class GitHubAuthRequest(BaseModel):
    """Requête d'authentification GitHub"""
    code: str

class OAuthUserInfo(BaseModel):
    """Informations utilisateur OAuth"""
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    avatar_url: Optional[str] = None
    provider: str  # "google" ou "github"