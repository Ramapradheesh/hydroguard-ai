from fastapi import APIRouter
from app.api.v1.endpoints import health, predict, train

api_router = APIRouter()
api_router.include_router(health.router, tags=["Health"])
api_router.include_router(predict.router, prefix="/predict", tags=["Prediction"])
api_router.include_router(train.router, prefix="/train", tags=["Model Training"])
