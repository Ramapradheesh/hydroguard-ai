from fastapi import APIRouter, HTTPException
from app.models.schemas import (
    PredictionInput,
    PredictionOutput,
    ZoneTelemetryInput,
    RiskPredictionOutput,
    BatchPredictionRequest,
    BatchPredictionResponse
)
from app.services.predictor import predictor

router = APIRouter()

@router.post("", response_model=PredictionOutput)
@router.post("/", response_model=PredictionOutput)
def predict_flood_risk(input_data: PredictionInput):
    """
    Standard AI Flash Flood Prediction Endpoint (Stage 7).
    Accepts meteorological and geomorphic features and returns
    risk classification, calibrated probability, confidence, and transparency metadata.
    """
    try:
        return predictor.predict_from_features(input_data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@router.post("/risk-assessment", response_model=RiskPredictionOutput)
def assess_single_zone(telemetry: ZoneTelemetryInput):
    """Legacy endpoint for backward compatibility."""
    try:
        return predictor.predict_single(telemetry)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@router.post("/batch-zones", response_model=BatchPredictionResponse)
def assess_batch_zones(request: BatchPredictionRequest):
    """Batch assessment endpoint for multi-zone city monitoring."""
    try:
        return predictor.predict_batch(request.zones)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Batch prediction error: {str(e)}")
