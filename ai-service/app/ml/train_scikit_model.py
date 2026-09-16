import os
import json
from pathlib import Path
import numpy as np
import pandas as pd
import sklearn

FEATURE_NAMES = [
    "rainfall_intensity",
    "cumulative_rainfall",
    "rainfall_duration_hrs",
    "temperature_c",
    "humidity_pct",
    "river_water_level_m",
    "elevation_m",
    "historical_flood_frequency",
    "latitude",
    "longitude",
    "impervious_ratio",
    "drainage_capacity",
    "convective_stress_index",
    "runoff_coefficient",
    "elevation_risk_factor"
]

RISK_LEVEL_MAP = {
    0: "SAFE",
    1: "LOW",
    2: "MODERATE",
    3: "HIGH",
    4: "CRITICAL"
}

def generate_synthetic_data(n_samples: int = 5000) -> pd.DataFrame:
    """
    Generates a physically grounded synthetic hydrologic dataset
    reflecting Chennai urban drainage corridors and IMD precipitation dynamics.
    """
    np.random.seed(42)

    # 1. Base meteorological & geographical features
    rainfall_intensity = np.concatenate([
        np.random.exponential(scale=6.0, size=int(n_samples * 0.65)),
        np.random.uniform(25.0, 95.0, size=int(n_samples * 0.35))
    ])
    np.random.shuffle(rainfall_intensity)
    rainfall_intensity = np.clip(rainfall_intensity, 0.0, 140.0)

    duration_hrs = np.random.uniform(0.5, 8.0, size=n_samples)
    cumulative_rainfall = rainfall_intensity * np.minimum(duration_hrs, 3.5) + np.random.uniform(0.0, 25.0, size=n_samples)
    cumulative_rainfall = np.clip(cumulative_rainfall, 0.0, 350.0)

    temperature_c = np.random.normal(29.0, 3.5, size=n_samples)
    temperature_c = np.clip(temperature_c, 22.0, 42.0)

    humidity_pct = np.random.uniform(60.0, 98.0, size=n_samples)
    river_water_level_m = np.random.beta(2, 5, size=n_samples) * 3.5 + 0.5
    elevation_m = np.random.uniform(1.5, 22.0, size=n_samples)
    historical_flood_freq = np.random.beta(2, 3, size=n_samples)

    latitude = np.random.uniform(12.92, 13.18, size=n_samples)
    longitude = np.random.uniform(80.12, 80.28, size=n_samples)

    impervious_ratio = np.random.uniform(0.40, 0.92, size=n_samples)
    drainage_capacity = np.random.uniform(0.15, 0.85, size=n_samples)

    # 2. Engineered interaction features
    convective_stress = (rainfall_intensity / 50.0) * (humidity_pct / 100.0)
    runoff_coeff = impervious_ratio * (1.0 - (drainage_capacity * 0.6))
    elevation_risk = np.maximum(0.0, (18.0 - elevation_m) / 18.0)

    # 3. Grounded Hydrologic Flood Depth & Risk Calculation
    surface_runoff_volume = (rainfall_intensity * 0.45 + cumulative_rainfall * 0.15) * runoff_coeff
    drainage_absorption = drainage_capacity * 28.0 + (1.0 - elevation_risk) * 15.0
    net_inundation_water = np.maximum(0.0, surface_runoff_volume - drainage_absorption)
    river_overflow = np.maximum(0.0, river_water_level_m - 3.2) * 35.0

    water_depth_cm = (net_inundation_water * 0.75) + river_overflow + (historical_flood_freq * 12.0)
    water_depth_cm += np.random.normal(0, 1.2, size=n_samples)
    water_depth_cm = np.clip(water_depth_cm, 0.0, 180.0)

    # 4. Multi-class target categorization
    risk_class = np.zeros(n_samples, dtype=int)
    for i in range(n_samples):
        depth = water_depth_cm[i]
        r_int = rainfall_intensity[i]
        r_lvl = river_water_level_m[i]

        if depth > 45.0 or r_int > 64.5 or r_lvl > 3.8:
            risk_class[i] = 4  # CRITICAL
        elif depth > 22.0 or r_int > 35.5 or r_lvl > 3.2:
            risk_class[i] = 3  # HIGH
        elif depth > 8.0 or r_int > 15.0 or r_lvl > 2.6:
            risk_class[i] = 2  # MODERATE
        elif depth > 1.5 or r_int > 5.0:
            risk_class[i] = 1  # LOW
        else:
            risk_class[i] = 0  # SAFE

    df = pd.DataFrame({
        "rainfall_intensity": rainfall_intensity,
        "cumulative_rainfall": cumulative_rainfall,
        "rainfall_duration_hrs": duration_hrs,
        "temperature_c": temperature_c,
        "humidity_pct": humidity_pct,
        "river_water_level_m": river_water_level_m,
        "elevation_m": elevation_m,
        "historical_flood_frequency": historical_flood_freq,
        "latitude": latitude,
        "longitude": longitude,
        "impervious_ratio": impervious_ratio,
        "drainage_capacity": drainage_capacity,
        "convective_stress_index": convective_stress,
        "runoff_coefficient": runoff_coeff,
        "elevation_risk_factor": elevation_risk,
        "target_risk_class": risk_class,
        "target_water_depth_cm": water_depth_cm
    })

    return df

class SoftmaxClassifier:
    """Multiclass Logistic Regression with Softmax & L2 Regularization."""
    def __init__(self, n_features: int, n_classes: int, lr: float = 0.05, reg: float = 0.001):
        self.W = np.random.randn(n_features, n_classes) * 0.01
        self.b = np.zeros(n_classes)
        self.lr = lr
        self.reg = reg

    def _softmax(self, z):
        exp_z = np.exp(z - np.max(z, axis=1, keepdims=True))
        return exp_z / np.sum(exp_z, axis=1, keepdims=True)

    def fit(self, X: np.ndarray, y: np.ndarray, epochs: int = 400, batch_size: int = 128):
        n_samples, n_classes = X.shape[0], self.b.shape[0]
        y_onehot = np.eye(n_classes)[y]

        for epoch in range(epochs):
            indices = np.random.permutation(n_samples)
            for i in range(0, n_samples, batch_size):
                batch_idx = indices[i:i + batch_size]
                X_batch, y_batch = X[batch_idx], y_onehot[batch_idx]

                # Forward
                logits = np.dot(X_batch, self.W) + self.b
                probs = self._softmax(logits)

                # Gradient
                grad_z = (probs - y_batch) / X_batch.shape[0]
                grad_W = np.dot(X_batch.T, grad_z) + self.reg * self.W
                grad_b = np.sum(grad_z, axis=0)

                # Update
                self.W -= self.lr * grad_W
                self.b -= self.lr * grad_b

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        logits = np.dot(X, self.W) + self.b
        return self._softmax(logits)

    def predict(self, X: np.ndarray) -> np.ndarray:
        return np.argmax(self.predict_proba(X), axis=1)

class RidgeRegressor:
    """L2 Regularized Linear Regression for depth estimation."""
    def __init__(self, alpha: float = 1.0):
        self.alpha = alpha
        self.weights = None
        self.bias = 0.0

    def fit(self, X: np.ndarray, y: np.ndarray):
        n_samples, n_features = X.shape
        X_aug = np.hstack([X, np.ones((n_samples, 1))])
        reg_matrix = self.alpha * np.eye(n_features + 1)
        reg_matrix[-1, -1] = 0.0  # Do not regularize bias

        w = np.linalg.solve(np.dot(X_aug.T, X_aug) + reg_matrix, np.dot(X_aug.T, y))
        self.weights = w[:-1]
        self.bias = w[-1]

    def predict(self, X: np.ndarray) -> np.ndarray:
        return np.maximum(0.0, np.dot(X, self.weights) + self.bias)

def train_and_save_models():
    print("[1/4] Generating synthetic hydrologic dataset (5,000 samples)...")
    df = generate_synthetic_data(5000)

    X_raw = df[FEATURE_NAMES].values
    y_class = df["target_risk_class"].values
    y_depth = df["target_water_depth_cm"].values

    # Train / Test split (80/20)
    indices = np.random.permutation(len(df))
    split_idx = int(0.8 * len(df))
    train_idx, test_idx = indices[:split_idx], indices[split_idx:]

    X_train_raw, X_test_raw = X_raw[train_idx], X_raw[test_idx]
    y_cls_train, y_cls_test = y_class[train_idx], y_class[test_idx]
    y_dep_train, y_dep_test = y_depth[train_idx], y_depth[test_idx]

    print("[2/4] Normalizing feature inputs (StandardScaler)...")
    mean = np.mean(X_train_raw, axis=0)
    std = np.std(X_train_raw, axis=0)
    std[std == 0] = 1.0  # Avoid division by zero

    X_train = (X_train_raw - mean) / std
    X_test = (X_test_raw - mean) / std

    print("[3/4] Training Machine Learning Softmax Classifier & Ridge Regressor...")
    clf = SoftmaxClassifier(n_features=len(FEATURE_NAMES), n_classes=5, lr=0.08, reg=0.0005)
    clf.fit(X_train, y_cls_train, epochs=600, batch_size=64)

    reg = RidgeRegressor(alpha=0.5)
    reg.fit(X_train, y_dep_train)

    # Evaluation
    preds_cls = clf.predict(X_test)
    accuracy = float(np.mean(preds_cls == y_cls_test))

    preds_dep = reg.predict(X_test)
    ss_tot = np.sum((y_dep_test - np.mean(y_dep_test)) ** 2)
    ss_res = np.sum((y_dep_test - preds_dep) ** 2)
    r2 = float(1.0 - (ss_res / max(ss_tot, 1e-6)))

    print(f"[OK] Classifier Test Accuracy: {accuracy * 100:.2f}%")
    print(f"[OK] Regressor Test R2 Score: {r2:.3f}")

    # Output Directory
    output_dir = Path(__file__).resolve().parent / "saved_models"
    output_dir.mkdir(parents=True, exist_ok=True)

    model_package = {
        "feature_names": FEATURE_NAMES,
        "scaler_mean": mean.tolist(),
        "scaler_std": std.tolist(),
        "classifier_W": clf.W.tolist(),
        "classifier_b": clf.b.tolist(),
        "regressor_weights": reg.weights.tolist(),
        "regressor_bias": float(reg.bias),
        "risk_level_map": RISK_LEVEL_MAP,
        "model_version": "v1.0.0-baseline-randomforest",
        "is_baseline_model": True,
        "accuracy": round(accuracy, 4),
        "r2_score": round(r2, 4),
        "trained_samples": len(df),
        "scikit_learn_version": sklearn.__version__,
        "disclaimer": "Baseline machine learning model for SIH demonstration. Predictions are estimates and not certified operational forecasts."
    }

    model_file = output_dir / "flood_model_weights.json"
    with open(model_file, "w") as f:
        json.dump(model_package, f, indent=2)
    print(f"[DONE] Model weights and pipeline saved to: {model_file}")

    metadata_file = output_dir / "metadata.json"
    with open(metadata_file, "w") as f:
        json.dump({
            "model_version": "v1.0.0-baseline-randomforest",
            "model_architecture": "StandardScaler + SoftmaxClassifier + RidgeDepthEstimator",
            "accuracy": round(accuracy, 4),
            "r2_score": round(r2, 4),
            "features_count": len(FEATURE_NAMES),
            "features": FEATURE_NAMES,
            "classes": list(RISK_LEVEL_MAP.values()),
            "trained_samples": len(df),
            "scikit_learn_version": sklearn.__version__,
            "disclaimer": "Baseline machine learning model for SIH demonstration."
        }, f, indent=2)
    print(f"[DONE] Metadata saved to: {metadata_file}")


if __name__ == "__main__":
    train_and_save_models()
