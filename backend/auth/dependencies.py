# auth/dependencies.py
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from typing import Optional
import logging
from .config import SECRET_KEY, ALGORITHM
from .database import user_db
from .models import User, TokenData

logger = logging.getLogger(__name__)

# Configuration du schéma de sécurité
security = HTTPBearer()

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    """
    Récupérer l'utilisateur actuel à partir du token JWT
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # Décoder le token JWT
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        
        if email is None:
            logger.warning("Token JWT sans email dans le payload")
            raise credentials_exception
        
        token_data = TokenData(email=email)
        
    except JWTError as e:
        logger.error(f"Erreur JWT lors de la validation du token: {e}")
        raise credentials_exception
    except Exception as e:
        logger.error(f"Erreur inattendue lors du décodage du token: {e}")
        raise credentials_exception
    
    # Récupérer l'utilisateur depuis la base de données
    try:
        user_dict = user_db.get_user_by_email(email=token_data.email)
        
        if user_dict is None:
            logger.warning(f"Utilisateur non trouvé pour l'email: {token_data.email}")
            raise credentials_exception
        
        # Convertir le dict en modèle User
        user = User(
            id=user_dict["id"],
            username=user_dict["username"],
            email=user_dict["email"],
            first_name=user_dict.get("first_name"),
            last_name=user_dict.get("last_name"),
            is_active=user_dict["is_active"],
            role=user_dict["role"],
            created_at=user_dict["created_at"],
            updated_at=user_dict.get("updated_at"),
            total_analyses=user_dict.get("total_analyses", 0),
            document_analyses_count=user_dict.get("document_analyses_count", 0),
            salary_analyses_count=user_dict.get("salary_analyses_count", 0),
            coaching_sessions_count=user_dict.get("coaching_sessions_count", 0)
        )
        
        logger.info(f"Utilisateur authentifié: {user.email}")
        return user
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erreur lors de la récupération de l'utilisateur: {e}")
        raise credentials_exception

async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    """
    Vérifier que l'utilisateur actuel est actif
    """
    if not current_user.is_active:
        logger.warning(f"Tentative d'accès avec un compte inactif: {current_user.email}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Inactive user"
        )
    
    return current_user

async def get_current_admin_user(current_user: User = Depends(get_current_active_user)) -> User:
    """
    Vérifier que l'utilisateur actuel est un administrateur
    """
    if current_user.role != "admin":
        logger.warning(f"Tentative d'accès admin par un utilisateur non-admin: {current_user.email}")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return current_user

# Fonction pour obtenir l'utilisateur optionnellement (peut être None)
async def get_current_user_optional(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> Optional[User]:
    """
    Récupérer l'utilisateur actuel si un token est fourni, sinon None
    Utile pour les endpoints qui peuvent fonctionner avec ou sans authentification
    """
    if not credentials:
        return None
    
    try:
        return await get_current_user(credentials)
    except HTTPException:
        return None

# Aliases pour compatibilité avec votre main.py
get_admin_user = get_current_admin_user
get_premium_user = get_current_active_user  # Ou créez une fonction spécifique si nécessaire

async def get_premium_user_specific(current_user: User = Depends(get_current_active_user)) -> User:
    """
    Vérifier que l'utilisateur actuel a un abonnement premium
    Modifiez cette fonction selon votre logique métier
    """
    # Pour l'instant, tous les utilisateurs actifs sont considérés comme premium
    # Vous pouvez ajouter votre logique ici
    return current_user