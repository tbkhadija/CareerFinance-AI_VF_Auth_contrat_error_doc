# routers/salary_enhanced.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, validator
from typing import List, Optional, Any, Dict

from services.supabase_salary_rag_service import supabase_salary_rag

router = APIRouter()

# ---------- Schemas ----------
class Recommendation(BaseModel):
    title: str
    description: str
    priority: str

class Trend(BaseModel):
    title: str
    detail: str

class Step(BaseModel):
    numero: int
    contenu: str

class SalaryRequest(BaseModel):
    jobTitle: str
    location: str
    experienceYears: int
    currentSalary: int

    @validator('jobTitle')
    def validate_job_title(cls, v):
        if not v or len(v.strip()) < 2:
            raise ValueError('Le titre du poste doit contenir au moins 2 caractères')
        return v.strip()

    @validator('location')
    def validate_location(cls, v):
        if not v or len(v.strip()) < 2:
            raise ValueError('La localisation doit contenir au moins 2 caractères')
        return v.strip()

    @validator('experienceYears')
    def validate_experience_years(cls, v):
        if v < 0 or v > 50:
            raise ValueError("Les années d'expérience doivent être entre 0 et 50")
        return v

    @validator('currentSalary')
    def validate_current_salary(cls, v):
        if v < 1000 or v > 1_000_000:
            raise ValueError('Le salaire doit être entre 1 000 et 1 000 000 MAD/mois')
        return v

class SalaryResponse(BaseModel):
    moyenne: int
    ecart: int
    ecart_pourcent: float
    minimum: int
    maximum: int
    percentile: int
    recommandations: List[Recommendation]
    tendances: List[Trend]
    etapes: List[Step]
    salaireActuel: int
    jobTitle: str
    location: str
    experienceYears: int
    dataQuality: Optional[dict] = None
    marketUsed: Optional[str] = None

# ---------- Routes ----------
@router.get("/")
async def salary_enhanced_documentation():
    return {
        "title": "Système d'Analyse Salariale Intelligent (Supabase + Gemini)",
        "description": "Analyse salariale basée sur RAG avec support multi-marchés",
        "unit": "MAD/mois",
        "version": "3.0.0",
        "features": [
            "Déduction automatique ville/pays depuis localisation",
            "Support multi-marchés (Maghreb, Européen, Nord-Américain, etc.)",
            "Validation intelligente des données",
            "Chunking et embedding automatiques",
            "RAG avec recherche contextuelle progressive",
            "Analyse par Gemini AI",
        ],
        "endpoints": {
            "POST /api/salary-enhanced/analyze": "Analyse salariale complète",
            "POST /api/salary-enhanced/dataset/backfill": "Créer chunks/embeddings depuis salary_dataset",
            "POST /api/salary-enhanced/dataset/reload": "Recharger l'index FAISS",
            "GET  /api/salary-enhanced/dataset/status": "Statut du système RAG",
            "POST /api/salary-enhanced/dataset/validate": "Valider données existantes",
        },
    }

@router.post("/analyze", response_model=SalaryResponse)
async def analyze_salary(data: SalaryRequest):
    """
    Pipeline:
    1) Seed si nécessaire (premier run)
    2) Stocke l'entrée (avec estimation min/max et statut)
    3) Chunk + embed + (re)build index si entrée valide
    4) Analyse (RAG + Gemini) — renvoie toujours un dict complet
    """
    try:
        # 1. Seed si nécessaire (no-op si déjà prêt)
        try:
            supabase_salary_rag.seed_if_needed()
        except Exception:
            pass

        # 2. Enregistrement de l'entrée
        row_id, status = supabase_salary_rag.store_user_entry(
            job_title=data.jobTitle,
            location=data.location,
            experience_years=data.experienceYears,
            current_salary=float(data.currentSalary),
            user_id=1,  # TODO: remplacer par l'ID utilisateur courant si auth
        )

        # 3. Chunk/embedding/index seulement si valide
        chunks_created = 0
        if not str(status).lower().startswith("non"):
            try:
                supabase_salary_rag.chunk_row(row_id)
                chunks_created = supabase_salary_rag.embed_new_chunks()
                supabase_salary_rag.build_or_load_faiss()
            except Exception as e:
                # On log mais on n'échoue pas; l'analyse peut encore se faire
                print(f"Avertissement chunk/embed/faiss: {e}")

        # 4. Analyse principale
        analysis_result: Dict[str, Any] = supabase_salary_rag.analyze_with_gemini(
            data.jobTitle, data.location, data.experienceYears, data.currentSalary
        )
        if not isinstance(analysis_result, dict):
            raise RuntimeError("Analyse retournée vide")

        # enrichissement UI
        analysis_result.update({
            "salaireActuel": data.currentSalary,
            "jobTitle": data.jobTitle,
            "location": data.location,
            "experienceYears": data.experienceYears,
        })
        analysis_result.setdefault("dataQuality", {})
        analysis_result["dataQuality"].update({
            "source": "supabase",
            "unit": "MAD/mois",
            "entryStatus": status,
            "rowId": row_id,
            "chunksCreated": chunks_created,
        })

        return analysis_result

    except ValueError as e:
        raise HTTPException(status_code=422, detail=f"Données invalides: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur analyse salariale: {str(e)}")

@router.post("/dataset/backfill")
async def dataset_backfill():
    try:
        created_result = supabase_salary_rag.backfill_chunks_from_salary_dataset(only_status="valide")
        embedded_count = supabase_salary_rag.embed_new_chunks()
        faiss_ok = supabase_salary_rag.build_or_load_faiss()
        return {
            "success": True,
            "chunks_created": created_result.get("created", 0),
            "rows_scanned": created_result.get("scanned", 0),
            "embeddings_created": embedded_count,
            "faiss_rebuilt": faiss_ok,
            "status": supabase_salary_rag.status(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur backfill: {str(e)}")

@router.post("/dataset/reload")
async def dataset_reload():
    try:
        embedded_count = supabase_salary_rag.embed_new_chunks()
        faiss_ok = supabase_salary_rag.build_or_load_faiss()
        system_status = supabase_salary_rag.status()
        return {
            "success": faiss_ok,
            "embeddings_created": embedded_count,
            **system_status,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur reload: {str(e)}")

@router.get("/dataset/status")
async def dataset_status():
    try:
        status = supabase_salary_rag.status()
        return status
    except Exception as e:
        return {"error": str(e), "system_ready": False}

@router.post("/dataset/validate")
async def validate_dataset():
    # Placeholder de revalidation (à implémenter au besoin)
    return {"message": "Fonction de revalidation à implémenter", "status": "pending"}

@router.get("/markets")
async def get_supported_markets():
    from services.supabase_salary_rag_service import CITIES_DATABASE, get_market_from_country
    markets_info: Dict[str, Dict[str, List[str]]] = {}
    for country, cities in CITIES_DATABASE.items():
        market = get_market_from_country(country)
        if market not in markets_info:
            markets_info[market] = {"countries": [], "sample_cities": []}
        markets_info[market]["countries"].append(country)
        markets_info[market]["sample_cities"].extend(list(cities)[:5])
    return {
        "supported_markets": markets_info,
        "total_countries": len(CITIES_DATABASE),
        "total_cities": sum(len(cities) for cities in CITIES_DATABASE.values()),
    }

@router.post("/debug/search")
async def debug_search_process(data: SalaryRequest):
    try:
        debug_info = supabase_salary_rag.debug_search_process(
            data.jobTitle, data.location, data.experienceYears
        )
        return debug_info
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur debug: {str(e)}")
