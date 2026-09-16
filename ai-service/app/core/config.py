import os
from pathlib import Path
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "HydroGuard Flash Flood Prediction Engine"
    API_V1_STR: str = "/api/v1"
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    ENVIRONMENT: str = "development"
    
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    MODEL_DIR: Path = BASE_DIR / "app" / "ml" / "saved_models"
    MODEL_PATH: Path = MODEL_DIR / "flood_model.joblib"
    REGRESSOR_PATH: Path = MODEL_DIR / "flood_depth_regressor.joblib"
    SCALER_PATH: Path = MODEL_DIR / "scaler.joblib"
    METADATA_PATH: Path = MODEL_DIR / "metadata.json"

    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
