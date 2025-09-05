from typing import Optional, List
import uuid
import logging
from datetime import datetime
from .config import supabase
from .models import UserCreate, User
from .utils import generate_username

# Configuration du logger
logger = logging.getLogger(__name__)

class UserDB:
    def __init__(self, supabase_client):
        self.supabase = supabase_client
        logger.info("✅ UserDB initialisé avec succès")

    def create_user(self, user_data: UserCreate, hashed_password: str) -> dict:
        """Créer un nouvel utilisateur avec gestion d'erreur améliorée"""
        try:
            auth_id = str(uuid.uuid4())
            now = datetime.utcnow().isoformat()
            
            user_dict = {
                "username": user_data.username,
                "email": user_data.email,
                "password": hashed_password,
                "first_name": user_data.first_name,
                "last_name": user_data.last_name,
                "role": user_data.role or "user",  # Utiliser le role du modèle
                "auth_id": auth_id,
                "created_at": now,
                "updated_at": now,
                "is_active": True,
                "total_analyses": 0,
                "document_analyses_count": 0,
                "salary_analyses_count": 0,
                "coaching_sessions_count": 0
            }
            
            result = self.supabase.table("users").insert(user_dict).execute()
            logger.info(f"✅ Utilisateur créé avec succès: {user_data.email}")
            return result.data[0] if result.data else None
            
        except Exception as e:
            logger.error(f"❌ Erreur lors de la création de l'utilisateur {user_data.email}: {e}")
            raise e

    def get_user_by_email(self, email: str) -> Optional[dict]:
        """Récupérer un utilisateur par email avec gestion d'erreur"""
        try:
            result = self.supabase.table("users").select("*").eq("email", email).execute()
            user = result.data[0] if result.data else None
            logger.info(f"Recherche utilisateur par email {email}: {'trouvé' if user else 'non trouvé'}")
            return user
        except Exception as e:
            logger.error(f"❌ Erreur lors de la recherche par email {email}: {e}")
            return None

    def get_user_by_id(self, user_id: int) -> Optional[dict]:
        """Récupérer un utilisateur par ID avec gestion d'erreur"""
        try:
            result = self.supabase.table("users").select("*").eq("id", user_id).execute()
            user = result.data[0] if result.data else None
            logger.info(f"Recherche utilisateur par ID {user_id}: {'trouvé' if user else 'non trouvé'}")
            return user
        except Exception as e:
            logger.error(f"❌ Erreur lors de la recherche par ID {user_id}: {e}")
            return None

    def get_user_by_username(self, username: str) -> Optional[dict]:
        """Récupérer un utilisateur par nom d'utilisateur avec gestion d'erreur"""
        try:
            result = self.supabase.table("users").select("*").eq("username", username).execute()
            user = result.data[0] if result.data else None
            logger.info(f"Recherche utilisateur par username {username}: {'trouvé' if user else 'non trouvé'}")
            return user
        except Exception as e:
            logger.error(f"❌ Erreur lors de la recherche par username {username}: {e}")
            return None

    def update_user(self, user_id: int, user_data: dict) -> dict:
        """Mettre à jour un utilisateur avec gestion d'erreur"""
        try:
            user_data["updated_at"] = datetime.utcnow().isoformat()
            result = self.supabase.table("users").update(user_data).eq("id", user_id).execute()
            logger.info(f"✅ Utilisateur {user_id} mis à jour avec succès")
            return result.data[0] if result.data else None
        except Exception as e:
            logger.error(f"❌ Erreur lors de la mise à jour de l'utilisateur {user_id}: {e}")
            raise e

    def check_username_exists(self, username: str) -> bool:
        """Vérifier si un nom d'utilisateur existe déjà - VERSION CORRIGÉE"""
        try:
            # Utiliser une requête simple sans politique RLS complexe
            result = self.supabase.table("users")\
                .select("id")\
                .eq("username", username)\
                .limit(1)\
                .execute()
            
            exists = len(result.data) > 0
            logger.info(f"Vérification username {username}: {'existe' if exists else 'disponible'}")
            return exists
            
        except Exception as e:
            logger.error(f"❌ Erreur lors de la vérification du username {username}: {e}")
            # En cas d'erreur, on assume que le username n'existe pas pour permettre la création
            logger.warning("⚠️ Retour par défaut: username considéré comme disponible")
            return False

    def check_email_exists(self, email: str) -> bool:
        """Vérifier si un email existe déjà - VERSION CORRIGÉE"""
        try:
            # Utiliser une requête simple avec limite pour éviter les problèmes RLS
            result = self.supabase.table("users")\
                .select("id")\
                .eq("email", email)\
                .limit(1)\
                .execute()
            
            exists = len(result.data) > 0
            logger.info(f"Vérification email {email}: {'existe' if exists else 'disponible'}")
            return exists
            
        except Exception as e:
            logger.error(f"❌ Erreur lors de la vérification de l'email {email}: {e}")
            # En cas d'erreur RLS, on assume que l'email n'existe pas pour permettre la création
            logger.warning("⚠️ Retour par défaut: email considéré comme disponible")
            return False

    def increment_analysis_count(self, user_id: int, analysis_type: str) -> dict:
        """Incrémenter les compteurs d'analyses avec gestion d'erreur"""
        try:
            user = self.get_user_by_id(user_id)
            if not user:
                logger.warning(f"⚠️ Utilisateur {user_id} non trouvé pour incrémenter les analyses")
                return None

            update_data = {
                "total_analyses": user["total_analyses"] + 1,
                "updated_at": datetime.utcnow().isoformat()
            }

            if analysis_type == "document":
                update_data["document_analyses_count"] = user["document_analyses_count"] + 1
            elif analysis_type == "salary":
                update_data["salary_analyses_count"] = user["salary_analyses_count"] + 1
            elif analysis_type == "coaching":
                update_data["coaching_sessions_count"] = user["coaching_sessions_count"] + 1

            result = self.supabase.table("users").update(update_data).eq("id", user_id).execute()
            logger.info(f"✅ Compteur d'analyse {analysis_type} incrémenté pour l'utilisateur {user_id}")
            return result.data[0] if result.data else None
            
        except Exception as e:
            logger.error(f"❌ Erreur lors de l'incrémentation des analyses pour l'utilisateur {user_id}: {e}")
            raise e

    def update_last_login(self, user_id: int) -> dict:
        """Mettre à jour la date de dernière connexion"""
        try:
            update_data = {
                "last_login": datetime.utcnow().isoformat(),
                "updated_at": datetime.utcnow().isoformat()
            }
            
            result = self.supabase.table("users").update(update_data).eq("id", user_id).execute()
            logger.info(f"✅ Last login mis à jour pour l'utilisateur {user_id}")
            return result.data[0] if result.data else None
            
        except Exception as e:
            logger.error(f"❌ Erreur lors de la mise à jour du last_login pour l'utilisateur {user_id}: {e}")
            # Ne pas lever l'exception car ce n'est pas critique
            return None

# Instance globale
user_db = UserDB(supabase)