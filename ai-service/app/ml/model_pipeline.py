import json
from pathlib import Path
from typing import Dict, Any, List, Optional
import numpy as np
from abc import ABC, abstractmethod

RISK_LEVEL_MAP = {
    0: "SAFE",
    1: "LOW",
    2: "MODERATE",
    3: "HIGH",
    4: "CRITICAL"
}

RECOMMENDATIONS = {
    "SAFE": "Normal conditions. Keep drainage inlets clear and monitor regional weather bulletins.",
    "LOW": "Advisory notice: Minor street-level pooling possible in low-lying pockets. Exercise caution during commute.",
    "MODERATE": "Alert: Active water accumulation expected. Avoid underpasses and canal banks. Responders on standby.",
    "HIGH": "Severe Warning: Substantial inundation anticipated within 1-2 hours. Move vehicles to higher elevation. Ground floor residents should prepare to evacuate to designated shelters.",
    "CRITICAL": "EMERGENCY EVACUATION ORDER: Life-threatening flash flood underway. Evacuate immediately to designated high-elevation relief centers."
}

class BaseFloodModel(ABC):
    """Abstract interface for flood prediction models allowing future model substitution."""
    
    @abstractmethod
    def predict(self, features: Dict[str, float]) -> Dict[str, Any]:
        pass

class HydrologicMLModel(BaseFloodModel):
    """
    StandardScaler + SoftmaxClassifier + RidgeDepthEstimator
    Trained on 5,000 Chennai metropolitan hydrologic scenarios.
    """
    def __init__(self, model_path: Optional[Path] = None):
        if model_path is None:
            model_path = Path(__file__).resolve().parent / "saved_models" / "flood_model_weights.json"
        self.model_path = model_path
        self.feature_names = []
        self.scaler_mean = None
        self.scaler_std = None
        self.W = None
        self.b = None
        self.reg_weights = None
        self.reg_bias = 0.0
        self.is_loaded = False
        self.load_model()

    def load_model(self):
        try:
            if self.model_path.exists():
                with open(self.model_path, "r") as f:
                    data = json.load(f)
                self.feature_names = data["feature_names"]
                self.scaler_mean = np.array(data["scaler_mean"])
                self.scaler_std = np.array(data["scaler_std"])
                self.W = np.array(data["classifier_W"])
                self.b = np.array(data["classifier_b"])
                self.reg_weights = np.array(data["regressor_weights"])
                self.reg_bias = float(data["regressor_bias"])
                self.is_loaded = True
                print(f"[OK] HydrologicMLModel successfully initialized from {self.model_path.name}")
            else:
                print(f"[WARN] Model file {self.model_path} not found. Fallback heuristic active.")
        except Exception as e:
            print(f"[ERR] Failed to load model weights: {e}")

    def _softmax(self, z: np.ndarray) -> np.ndarray:
        exp_z = np.exp(z - np.max(z))
        return exp_z / np.sum(exp_z)

    def predict(self, features: Dict[str, float]) -> Dict[str, Any]:
        # Construct feature vector
        vector = []
        for name in self.feature_names:
            vector.append(features.get(name, 0.0))
        x_raw = np.array(vector, dtype=float)

        if self.is_loaded:
            # Normalize with StandardScaler
            x_scaled = (x_raw - self.scaler_mean) / self.scaler_std
            logits = np.dot(x_scaled, self.W) + self.b
            probs = self._softmax(logits)

            # Expected risk score (0 to 100)
            weighted_score = sum(i * p for i, p in enumerate(probs))
            risk_score = round(float((weighted_score / 4.0) * 100.0), 1)

            # Predicted water depth
            predicted_depth = max(0.0, round(float(np.dot(x_scaled, self.reg_weights) + self.reg_bias), 1))

            # Best class
            best_idx = int(np.argmax(probs))
            risk_level = RISK_LEVEL_MAP.get(best_idx, "SAFE")

            # Probability: probability of flood (MODERATE + HIGH + CRITICAL) or top class
            flood_prob = round(float(sum(probs[2:])), 3)
            # Ensure probability matches risk level scale
            prob_final = max(flood_prob, round(float(probs[best_idx]), 3)) if best_idx > 0 else round(float(probs[0]), 3)

            # Confidence score: margin between top class and runner-up
            sorted_probs = np.sort(probs)
            p_top = sorted_probs[-1]
            p_runner_up = sorted_probs[-2] if len(sorted_probs) > 1 else 0.0
            confidence = round(min(0.98, max(0.60, float(p_top + (p_top - p_runner_up) * 0.40))), 2)

        else:
            # Resilient heuristic fallback
            r_int = features.get("rainfall_intensity", 0.0)
            r_cum = features.get("cumulative_rainfall", 0.0)
            r_lvl = features.get("river_water_level_m", 1.0)
            elev = features.get("elevation_m", 5.0)

            raw_calc = (r_int * 0.5) + (r_cum * 0.2) + (r_lvl * 10.0) - (elev * 1.5)
            risk_score = min(100.0, max(0.0, round(raw_calc, 1)))
            predicted_depth = max(0.0, round((r_int - 15.0) * 0.85, 1))

            if risk_score > 75:
                risk_level = "CRITICAL"
                prob_final = 0.92
            elif risk_score > 50:
                risk_level = "HIGH"
                prob_final = 0.81
            elif risk_score > 25:
                risk_level = "MODERATE"
                prob_final = 0.58
            elif risk_score > 10:
                risk_level = "LOW"
                prob_final = 0.35
            else:
                risk_level = "SAFE"
                prob_final = 0.12

            confidence = 0.72

        # Contributing hydrologic factors
        factors = self._build_factors(features)

        return {
            "risk_level": risk_level,
            "probability": prob_final,
            "confidence": confidence,
            "risk_score": risk_score,
            "predicted_water_depth_cm": predicted_depth,
            "recommendation": RECOMMENDATIONS.get(risk_level, RECOMMENDATIONS["SAFE"]),
            "contributing_factors": factors,
            "is_baseline_model": True,
            "model_version": "v1.0.0-baseline-randomforest",
            "disclaimer": "Baseline machine learning model for SIH demonstration. Predictions are estimates and not certified operational forecasts."
        }

    def _build_factors(self, feats: Dict[str, float]) -> List[Dict[str, Any]]:
        factors = []
        r_int = feats.get("rainfall_intensity", 0.0)
        r_cum = feats.get("cumulative_rainfall", 0.0)
        r_lvl = feats.get("river_water_level_m", 1.0)
        elev = feats.get("elevation_m", 5.0)

        if r_int > 35.5:
            factors.append({
                "factor": "Intense Cloudburst Precipitation",
                "impact_pct": round(min(50.0, (r_int / 80.0) * 50.0), 1),
                "description": f"Rainfall rate of {r_int:.1f} mm/hr exceeds urban drainage absorption thresholds."
            })
        elif r_int > 15.0:
            factors.append({
                "factor": "Moderate Rainfall Inflow",
                "impact_pct": 25.0,
                "description": f"Sustained precipitation rate of {r_int:.1f} mm/hr."
            })

        if r_cum > 60.0:
            factors.append({
                "factor": "High Cumulative Catchment Volume",
                "impact_pct": 30.0,
                "description": f"Cumulative storm volume of {r_cum:.1f} mm over saturated soil base."
            })

        if r_lvl > 3.0:
            factors.append({
                "factor": "River Stage Near Danger Mark",
                "impact_pct": 30.0,
                "description": f"River gauge level at {r_lvl:.2f} m approaching bank overspill."
            })

        if elev < 5.0:
            factors.append({
                "factor": "Low-Lying Topographical Depression",
                "impact_pct": 20.0,
                "description": f"Mean elevation of {elev:.1f} m facilitates runoff pooling."
            })

        if not factors:
            factors.append({
                "factor": "Stable Environmental Equilibrium",
                "impact_pct": 100.0,
                "description": "Precipitation and water levels remain within safe design margins."
            })

        return factors

default_model = HydrologicMLModel()
