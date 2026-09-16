from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class PredictionInput(BaseModel):
    """
    Standard input schema for AI flood risk prediction.
    Enforces valid ranges to protect against invalid data (HTTP 422).
    """
    rainfall_intensity: float = Field(..., ge=0.0, description="Current rainfall intensity (mm/hr)")
    cumulative_rainfall: float = Field(..., ge=0.0, description="Cumulative rainfall (mm)")
    rainfall_duration_hrs: Optional[float] = Field(default=1.0, ge=0.0, description="Storm duration (hours)")
    temperature: Optional[float] = Field(default=28.5, description="Ambient temperature (°C)")
    humidity: Optional[float] = Field(default=75.0, ge=0.0, le=100.0, description="Relative humidity (%)")
    river_water_level: Optional[float] = Field(default=1.0, ge=0.0, description="River gauge level (m)")
    elevation: Optional[float] = Field(default=5.0, description="Mean elevation above sea level (m)")
    historical_flood_frequency: Optional[float] = Field(default=0.3, ge=0.0, le=1.0, description="Historical flood frequency index")
    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude coordinate")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude coordinate")
    zone_id: Optional[str] = None
    zone_name: Optional[str] = None

class PredictionOutput(BaseModel):
    """
    Standard output schema matching requirements.
    Transparently reports baseline status and disclaimer.
    """
    risk_level: str  # SAFE, LOW, MODERATE, HIGH, CRITICAL
    probability: float = Field(..., ge=0.0, le=1.0)
    confidence: float = Field(..., ge=0.0, le=1.0)
    latitude: float
    longitude: float
    risk_score: float = Field(..., ge=0.0, le=100.0)
    predicted_water_depth_cm: float = Field(..., ge=0.0)
    timestamp: str
    is_baseline_model: bool = True
    model_version: str = "v1.0.0-baseline-randomforest"
    recommendation: Optional[str] = None
    contributing_factors: Optional[List[Dict[str, Any]]] = None
    disclaimer: str = "Baseline machine learning model for SIH demonstration. Predictions are estimates and not certified operational forecasts."

# Legacy zone-based schemas preserved for backwards compatibility
class ZoneTelemetryInput(BaseModel):
    zone_id: str
    zone_name: str
    rainfall_1h_mm: float = Field(..., ge=0.0, description="Rainfall intensity in last 1 hour (mm)")
    rainfall_3h_mm: float = Field(..., ge=0.0, description="Cumulative rainfall in last 3 hours (mm)")
    rainfall_6h_mm: float = Field(default=0.0, ge=0.0, description="Cumulative rainfall in last 6 hours (mm)")
    river_water_level_m: float = Field(default=1.0, ge=0.0, description="Current river gauge reading (m)")
    river_danger_level_m: float = Field(default=3.5, ge=0.1, description="Danger threshold for river level (m)")
    soil_moisture_pct: float = Field(default=40.0, ge=0.0, le=100.0, description="Soil saturation percentage (%)")
    elevation_m: float = Field(default=5.0, description="Mean elevation above sea level (m)")
    slope_deg: float = Field(default=1.0, ge=0.0, le=90.0, description="Topographical slope incline (degrees)")
    impervious_ratio: float = Field(default=0.7, ge=0.0, le=1.0, description="Impervious concrete coverage (0 to 1)")
    drainage_capacity: float = Field(default=0.5, ge=0.0, le=1.0, description="Stormwater drainage throughput capacity (0 to 1)")
    crowd_reports_count: int = Field(default=0, ge=0, description="Recent citizen flood reports in zone")
    avg_reported_depth_cm: float = Field(default=0.0, ge=0.0, description="Average reported water depth (cm)")

class ContributingFactor(BaseModel):
    factor: str
    impact_pct: float
    description: str

class RiskPredictionOutput(BaseModel):
    zone_id: str
    zone_name: str
    risk_score: float = Field(..., ge=0.0, le=100.0)
    risk_level: str
    flood_probability: float = Field(..., ge=0.0, le=1.0)
    predicted_water_depth_cm: float = Field(..., ge=0.0)
    contributing_factors: List[ContributingFactor]
    recommendation: str

class BatchPredictionRequest(BaseModel):
    zones: List[ZoneTelemetryInput]

class BatchPredictionResponse(BaseModel):
    predictions: List[RiskPredictionOutput]
    highest_risk_zone: Optional[str] = None
    overall_city_status: str

class ModelTrainingResponse(BaseModel):
    status: str
    classifier_accuracy: float
    regressor_r2_score: float
    samples_trained: int
    message: str
