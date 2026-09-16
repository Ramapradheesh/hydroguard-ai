import unittest
from app.ml.feature_pipeline import extract_features_from_telemetry
from app.ml.model_pipeline import HydrologicMLModel
from app.models.schemas import ZoneTelemetryInput

class TestAIService(unittest.TestCase):
    def setUp(self):
        self.model = HydrologicMLModel()

    def test_feature_extraction(self):
        sample_telemetry = ZoneTelemetryInput(
            zone_id="zone-adyar-basin",
            zone_name="Adyar River Basin",
            rainfall_1h_mm=75.0,
            rainfall_3h_mm=120.0,
            river_water_level_m=4.1,
            river_danger_level_m=4.0,
            soil_moisture_pct=85.0,
            elevation_m=3.5,
            slope_deg=2.5,
            impervious_ratio=0.75,
            drainage_capacity=0.4,
            crowd_reports_count=5,
            avg_reported_depth_cm=45.0
        )
        features = extract_features_from_telemetry(sample_telemetry)
        self.assertIn("rainfall_1h_mm", features)
        self.assertIn("rainfall_intensity_ratio", features)
        self.assertIn("river_stress_ratio", features)

    def test_model_prediction(self):
        sample_input = {
            "rainfall_1h_mm": 85.0,
            "rainfall_3h_mm": 140.0,
            "river_water_level_m": 4.5,
            "river_danger_level_m": 4.0,
            "soil_moisture_pct": 90.0,
            "elevation_m": 2.0,
            "slope_deg": 1.5,
            "impervious_ratio": 0.8,
            "drainage_capacity": 0.3,
            "crowd_reports_count": 8,
            "avg_reported_depth_cm": 60.0
        }
        result = self.model.predict(sample_input)
        self.assertIn("risk_level", result)
        self.assertIn("probability", result)
        self.assertIn("confidence", result)
        self.assertIn("predicted_water_depth_cm", result)
        self.assertGreaterEqual(result["probability"], 0.0)
        self.assertLessEqual(result["probability"], 1.0)

if __name__ == "__main__":
    unittest.main()
