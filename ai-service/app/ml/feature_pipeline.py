import numpy as np
import pandas as pd
from typing import List, Dict, Any
from app.models.schemas import ZoneTelemetryInput

FEATURE_COLUMNS = [
    "rainfall_1h_mm",
    "rainfall_3h_mm",
    "rainfall_intensity_ratio",
    "river_stress_ratio",
    "soil_saturation_index",
    "elevation_risk_factor",
    "slope_runoff_velocity",
    "impervious_ratio",
    "drainage_choke_factor",
    "crowd_hazard_signal"
]

def extract_features_from_telemetry(item: ZoneTelemetryInput) -> Dict[str, float]:
    """Calculates hydrologic and geomorphic features from raw telemetry."""
    # Short-term surge ratio
    intensity_ratio = item.rainfall_1h_mm / max(item.rainfall_3h_mm, 1.0)
    
    # River water level relative to danger threshold
    danger_mark = max(item.river_danger_level_m, 0.5)
    river_stress = min(2.5, item.river_water_level_m / danger_mark)
    
    # Soil saturation (0.0 to 1.0)
    soil_sat = item.soil_moisture_pct / 100.0
    
    # Low-lying elevation vulnerability (0 to 1, higher for elevations near/below sea level)
    elev_risk = max(0.0, min(1.0, (15.0 - item.elevation_m) / 15.0))
    
    # Runoff velocity component along topographical gradient
    slope_rad = np.radians(min(item.slope_deg, 45.0))
    slope_runoff = float(np.sin(slope_rad))
    
    # Inadequate drainage capacity increases ponding
    drainage_choke = 1.0 - max(0.0, min(1.0, item.drainage_capacity))
    
    # Crowd-sourced validation multiplier
    crowd_signal = min(1.0, (item.crowd_reports_count * 0.1) + (item.avg_reported_depth_cm / 80.0))

    return {
        "rainfall_1h_mm": float(item.rainfall_1h_mm),
        "rainfall_3h_mm": float(item.rainfall_3h_mm),
        "rainfall_intensity_ratio": float(intensity_ratio),
        "river_stress_ratio": float(river_stress),
        "soil_saturation_index": float(soil_sat),
        "elevation_risk_factor": float(elev_risk),
        "slope_runoff_velocity": float(slope_runoff),
        "impervious_ratio": float(item.impervious_ratio),
        "drainage_choke_factor": float(drainage_choke),
        "crowd_hazard_signal": float(crowd_signal),
    }

def convert_to_dataframe(telemetry_list: List[ZoneTelemetryInput]) -> pd.DataFrame:
    records = [extract_features_from_telemetry(t) for t in telemetry_list]
    return pd.DataFrame(records, columns=FEATURE_COLUMNS)
