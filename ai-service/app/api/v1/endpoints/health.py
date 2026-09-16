from fastapi import APIRouter
from app.services.predictor import predictor
from app.core.config import settings

router = APIRouter()

@router.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "environment": settings.ENVIRONMENT,
        "models_loaded": predictor.is_ready(),
        "metadata": predictor.metadata
    }
