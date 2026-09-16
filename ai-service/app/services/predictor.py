import os
import json
from pathlib import Path
from datetime import datetime, timezone
import numpy as np
from typing import List, Dict, Any, Optional
from app.core.config import settings
from app.models.schemas import (
    PredictionInput,
    PredictionOutput,
    ZoneTelemetryInput,
    RiskPredictionOutput,
    ContributingFactor,
    BatchPredictionResponse
)
from app.ml.feature_pipeline import extract_features_from_telemetry, FEATURE_COLUMNS
from app.ml.model_pipeline import HydrologicMLModel, default_model

class FloodPredictor:
    def __init__(self):
        self.ml_model = default_model
        self.metadata = {}
        self.load_metadata()

    def load_metadata(self):
        meta_path = settings.MODEL_DIR / "metadata.json"
        try:
            if meta_path.exists():
                with open(meta_path, "r") as f:
                    self.metadata = json.load(f)
        except Exception as e:
            print(f"[WARN] Could not load metadata: {e}")

    def predict_from_features(self, req: PredictionInput) -> PredictionOutput:
        """
        Primary inference pipeline for Stage 7.
        Preprocesses raw inputs, computes derived interaction features,
        and runs ML inference.
        """
        r_int = float(req.rainfall_intensity)
        r_cum = float(req.cumulative_rainfall)
        dur = float(req.rainfall_duration_hrs or 1.0)
        temp = float(req.temperature if req.temperature is not None else 28.5)
        hum = float(req.humidity if req.humidity is not None else 75.0)
        river_lvl = float(req.river_water_level if req.river_water_level is not None else 1.0)
        elev = float(req.elevation if req.elevation is not None else 5.0)
        flood_freq = float(req.historical_flood_frequency if req.historical_flood_frequency is not None else 0.3)
        impervious = 0.72
        drainage = 0.50

        # Derived hydrologic interaction features
        convective_stress = (r_int / 50.0) * (hum / 100.0)
        runoff_coeff = impervious * (1.0 - (drainage * 0.6))
        elev_risk = max(0.0, (18.0 - elev) / 18.0)

        feats = {
            "rainfall_intensity": r_int,
            "cumulative_rainfall": r_cum,
            "rainfall_duration_hrs": dur,
            "temperature_c": temp,
            "humidity_pct": hum,
            "river_water_level_m": river_lvl,
            "elevation_m": elev,
            "historical_flood_frequency": flood_freq,
            "latitude": req.latitude,
            "longitude": req.longitude,
            "impervious_ratio": impervious,
            "drainage_capacity": drainage,
            "convective_stress_index": convective_stress,
            "runoff_coefficient": runoff_coeff,
            "elevation_risk_factor": elev_risk
        }

        # Run ML model inference
        result = self.ml_model.predict(feats)

        now_iso = datetime.now(timezone.utc).isoformat()

        return PredictionOutput(
            risk_level=result["risk_level"],
            probability=result["probability"],
            confidence=result["confidence"],
            latitude=req.latitude,
            longitude=req.longitude,
            risk_score=result["risk_score"],
            predicted_water_depth_cm=result["predicted_water_depth_cm"],
            timestamp=now_iso,
            is_baseline_model=True,
            model_version=result["model_version"],
            recommendation=result["recommendation"],
            contributing_factors=result["contributing_factors"],
            disclaimer=result["disclaimer"]
        )

    def predict_single(self, telemetry: ZoneTelemetryInput) -> RiskPredictionOutput:
        """Legacy compatibility wrapper for zone telemetry."""
        prediction_req = PredictionInput(
            rainfall_intensity=telemetry.rainfall_1h_mm,
            cumulative_rainfall=telemetry.rainfall_3h_mm,
            river_water_level=telemetry.river_water_level_m,
            elevation=telemetry.elevation_m,
            latitude=13.0827,
            longitude=80.2707,
            zone_id=telemetry.zone_id,
            zone_name=telemetry.zone_name
        )
        out = self.predict_from_features(prediction_req)
        
        factors = [
            ContributingFactor(
                factor=f["factor"],
                impact_pct=f["impact_pct"],
                description=f["description"]
            )
            for f in (out.contributing_factors or [])
        ]

        return RiskPredictionOutput(
            zone_id=telemetry.zone_id,
            zone_name=telemetry.zone_name,
            risk_score=out.risk_score,
            risk_level=out.risk_level,
            flood_probability=out.probability,
            predicted_water_depth_cm=out.predicted_water_depth_cm,
            contributing_factors=factors,
            recommendation=out.recommendation or "Monitor conditions."
        )

    def predict_batch(self, zones: List[ZoneTelemetryInput]) -> BatchPredictionResponse:
        predictions = [self.predict_single(z) for z in zones]
        highest = max(predictions, key=lambda p: p.risk_score) if predictions else None
        
        max_level = highest.risk_level if highest else "SAFE"
        if max_level in ["HIGH", "CRITICAL"]:
            city_status = "RED_ALERT_FLASH_FLOOD_ACTIVE"
        elif max_level == "MODERATE":
            city_status = "ORANGE_ALERT_PREPAREDNESS"
        else:
            city_status = "GREEN_ALL_CLEAR"

        return BatchPredictionResponse(
            predictions=predictions,
            highest_risk_zone=highest.zone_id if highest else None,
            overall_city_status=city_status
        )

predictor = FloodPredictor()
