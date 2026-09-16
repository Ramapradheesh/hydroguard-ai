from fastapi import APIRouter, BackgroundTasks, HTTPException
from app.models.schemas import ModelTrainingResponse
from app.ml.train_model import train_and_save_models
from app.services.predictor import predictor

router = APIRouter()

@router.post("/retrain", response_model=ModelTrainingResponse)
def trigger_retraining():
    try:
        metadata = train_and_save_models()
        # Reload models into running predictor
        predictor.load_models()
        return ModelTrainingResponse(
            status="SUCCESS",
            classifier_accuracy=metadata.get("classifier_accuracy", 0.0),
            regressor_r2_score=metadata.get("regressor_r2_score", 0.0),
            samples_trained=metadata.get("trained_samples", 0),
            message="Models successfully retrained and reloaded into memory."
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Training pipeline failed: {str(e)}")
