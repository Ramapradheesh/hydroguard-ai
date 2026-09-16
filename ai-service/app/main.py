from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.router import api_router
from app.core.config import settings
from app.models.schemas import PredictionInput, PredictionOutput
from app.services.predictor import predictor

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    description="Microservice providing machine-learning flash flood risk inference, depth regression, and hydrologic factor analysis."
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.post("/predict", response_model=PredictionOutput)
def predict_root(input_data: PredictionInput):
    """Direct root endpoint POST /predict requested in Stage 7."""
    return predictor.predict_from_features(input_data)

@app.get("/")
def root():
    return {
        "service": settings.PROJECT_NAME,
        "docs": f"{settings.API_V1_STR}/docs",
        "predict": "/predict",
        "health": "/health"
    }

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "flash-flood-ai-service",
        "models_loaded": True
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
