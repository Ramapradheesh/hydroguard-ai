import os
import json
from pathlib import Path
import numpy as np
import pandas as pd
from app.core.config import settings

def generate_synthetic_training_data(n_samples: int = 4000):
    """
    Generates physically grounded synthetic hydrological dataset
    matching Indian urban flood scenarios (IMD rainfall thresholds & topography).
    """
    np.random.seed(42)

    # 1. Base hydrologic variables
    rainfall_1h = np.concatenate([
        np.random.exponential(scale=10.0, size=int(n_samples * 0.7)),
        np.random.uniform(40.0, 130.0, size=int(n_samples * 0.3))
    ])
    np.random.shuffle(rainfall_1h)
    rainfall_1h = np.clip(rainfall_1h, 0.0, 150.0)

    rainfall_3h = rainfall_1h + np.random.uniform(5.0, 80.0, size=n_samples)
    rainfall_3h = np.clip(rainfall_3h, rainfall_1h, 250.0)

    river_stress = np.random.beta(2, 5, size=n_samples) * 1.8 + 0.2
    soil_sat = np.random.uniform(0.2, 0.95, size=n_samples)
    elevation_risk = np.random.uniform(0.0, 1.0, size=n_samples)
    slope_runoff = np.random.uniform(0.02, 0.45, size=n_samples)
    impervious = np.random.uniform(0.4, 0.95, size=n_samples)
    drainage_choke = np.random.uniform(0.2, 0.9, size=n_samples)
    intensity_ratio = rainfall_1h / np.maximum(rainfall_3h, 1.0)
    crowd_hazard = np.random.uniform(0.0, 0.8, size=n_samples)

    # Hydrological interaction equation
    runoff_volume = (rainfall_1h * 0.45 + rainfall_3h * 0.20) * impervious * (1.0 + soil_sat * 0.5)
    retention = (1.0 - drainage_choke) * 35.0 + (1.0 - elevation_risk) * 20.0
    net_surplus = np.maximum(0.0, runoff_volume - retention)
    river_surcharge = np.maximum(0.0, river_stress - 1.0) * 40.0

    inundation_depth_cm = (net_surplus * 0.7) + river_surcharge + (crowd_hazard * 15.0)
    inundation_depth_cm += np.random.normal(0, 1.5, size=n_samples)
    inundation_depth_cm = np.clip(inundation_depth_cm, 0.0, 180.0)

    # Multiclass labels: 0=SAFE, 1=LOW, 2=MODERATE, 3=HIGH, 4=CRITICAL
    risk_labels = np.zeros(n_samples, dtype=int)
    for i in range(n_samples):
        depth = inundation_depth_cm[i]
        r1h = rainfall_1h[i]
        r_str = river_stress[i]
        if depth > 50.0 or r1h > 70.0 or r_str > 1.3:
            risk_labels[i] = 4
        elif depth > 25.0 or r1h > 45.0 or r_str > 1.0:
            risk_labels[i] = 3
        elif depth > 10.0 or r1h > 25.0 or r_str > 0.8:
            risk_labels[i] = 2
        elif depth > 2.0 or r1h > 10.0:
            risk_labels[i] = 1
        else:
            risk_labels[i] = 0

    X = np.column_stack([
        rainfall_1h,
        rainfall_3h,
        intensity_ratio,
        river_stress,
        soil_sat,
        elevation_risk,
        slope_runoff,
        impervious,
        drainage_choke,
        crowd_hazard
    ])

    return X, risk_labels, inundation_depth_cm

class PureNumPyHydrologicModel:
    """
    Lightweight, high-performance hydrologic classifier and regressor
    implemented in pure NumPy for zero-dependency resilience across all OS environments.
    """
    def __init__(self):
        self.mean_ = None
        self.std_ = None
        self.weights_class_ = None  # (n_features + 1, n_classes)
        self.weights_reg_ = None    # (n_features + 1,)
        self.feature_names = [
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

    def fit(self, X: np.ndarray, y_class: np.ndarray, y_depth: np.ndarray):
        # 1. Standardize features
        self.mean_ = np.mean(X, axis=0)
        self.std_ = np.std(X, axis=0) + 1e-7
        X_scaled = (X - self.mean_) / self.std_

        # Add bias term
        N, D = X_scaled.shape
        X_bias = np.hstack([np.ones((N, 1)), X_scaled])

        # 2. Train Multi-class Softmax Regression with L2 Regularization
        n_classes = 5
        W_class = np.zeros((D + 1, n_classes))
        
        # One-hot encode targets
        Y_onehot = np.zeros((N, n_classes))
        for k in range(n_classes):
            Y_onehot[y_class == k, k] = 1.0

        # Gradient Descent
        lr = 0.08
        reg = 0.01
        for epoch in range(400):
            logits = np.dot(X_bias, W_class)
            # stable softmax
            exp_logits = np.exp(logits - np.max(logits, axis=1, keepdims=True))
            probs = exp_logits / np.sum(exp_logits, axis=1, keepdims=True)
            
            grad = (np.dot(X_bias.T, (probs - Y_onehot)) / N) + (reg * W_class)
            W_class -= lr * grad

        self.weights_class_ = W_class

        # 3. Train Regularized Ridge Regression for Inundation Depth (closed-form)
        lambda_reg = 1.5
        I = np.eye(D + 1)
        I[0, 0] = 0  # don't regularize bias
        self.weights_reg_ = np.linalg.inv(X_bias.T @ X_bias + lambda_reg * I) @ (X_bias.T @ y_depth)

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        X_scaled = (X - self.mean_) / self.std_
        N = X_scaled.shape[0]
        X_bias = np.hstack([np.ones((N, 1)), X_scaled])
        logits = np.dot(X_bias, self.weights_class_)
        exp_logits = np.exp(logits - np.max(logits, axis=1, keepdims=True))
        return exp_logits / np.sum(exp_logits, axis=1, keepdims=True)

    def predict_depth(self, X: np.ndarray) -> np.ndarray:
        X_scaled = (X - self.mean_) / self.std_
        N = X_scaled.shape[0]
        X_bias = np.hstack([np.ones((N, 1)), X_scaled])
        depths = np.dot(X_bias, self.weights_reg_)
        return np.maximum(0.0, depths)

    def to_dict(self) -> dict:
        return {
            "mean": self.mean_.tolist(),
            "std": self.std_.tolist(),
            "weights_class": self.weights_class_.tolist(),
            "weights_reg": self.weights_reg_.tolist(),
            "feature_names": self.feature_names
        }

    def from_dict(self, data: dict):
        self.mean_ = np.array(data["mean"])
        self.std_ = np.array(data["std"])
        self.weights_class_ = np.array(data["weights_class"])
        self.weights_reg_ = np.array(data["weights_reg"])
        self.feature_names = data["feature_names"]

def train_and_save_models():
    settings.MODEL_DIR.mkdir(parents=True, exist_ok=True)
    print("[INFO] Generating hydrological training dataset...")
    X, y_class, y_depth = generate_synthetic_training_data(n_samples=4000)

    print("[ML] Training Pure NumPy Hydrologic Model...")
    model = PureNumPyHydrologicModel()
    model.fit(X, y_class, y_depth)

    # Evaluate accuracy
    probs = model.predict_proba(X)
    preds = np.argmax(probs, axis=1)
    acc = float(np.mean(preds == y_class))
    
    depth_preds = model.predict_depth(X)
    ss_tot = np.sum((y_depth - np.mean(y_depth)) ** 2)
    ss_res = np.sum((y_depth - depth_preds) ** 2)
    r2 = float(1.0 - (ss_res / ss_tot))

    print(f"[OK] Hydrologic Classifier Accuracy: {acc * 100:.2f}%")
    print(f"[OK] Inundation Depth Regressor R2: {r2:.4f}")

    # Save to JSON
    json_path = settings.MODEL_DIR / "flood_model_numpy.json"
    model_data = model.to_dict()
    model_data["accuracy"] = round(acc, 4)
    model_data["r2_score"] = round(r2, 4)

    with open(json_path, "w") as f:
        json.dump(model_data, f, indent=2)

    metadata = {
        "classifier_accuracy": round(acc, 4),
        "regressor_r2_score": round(r2, 4),
        "trained_samples": len(X),
        "feature_columns": model.feature_names,
        "risk_classes": ["SAFE", "LOW", "MODERATE", "HIGH", "CRITICAL"]
    }
    with open(settings.METADATA_PATH, "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"[SAVED] Trained models saved to {json_path}")
    return metadata

if __name__ == "__main__":
    train_and_save_models()
