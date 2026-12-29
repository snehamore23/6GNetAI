"""Model loading and inference service for 6GNetAI.

Loads the saved Logistic Regression model, StandardScaler, and LabelEncoder
once at application startup and reuses them for all prediction requests.
"""

from pathlib import Path

import joblib
import pandas as pd

MODELS_DIR = Path(__file__).resolve().parent.parent.parent / "models"
BEST_MODEL_PATH = MODELS_DIR / "best_model.joblib"
SCALER_PATH = MODELS_DIR / "scaler.joblib"
LABEL_ENCODER_PATH = MODELS_DIR / "label_encoder.joblib"

# Exact feature order used when training the scaler and model
FEATURE_ORDER = [
    "download_speed",
    "upload_speed",
    "latency",
    "packet_loss",
    "bandwidth_usage",
]


class ModelService:
    """Manages lazy-free, single-load access to trained ML artifacts."""

    def __init__(self) -> None:
        self.model = None
        self.scaler = None
        self.label_encoder = None
        self.load_count = 0
        self.load_error: str | None = None

    @property
    def is_loaded(self) -> bool:
        return (
            self.model is not None
            and self.scaler is not None
            and self.label_encoder is not None
        )

    def load_artifacts(self) -> None:
        """Load saved model, scaler, and label encoder once."""
        if self.is_loaded:
            return

        required_files = {
            "model": BEST_MODEL_PATH,
            "scaler": SCALER_PATH,
            "label_encoder": LABEL_ENCODER_PATH,
        }

        missing = [
            f"{name} ({path.name})"
            for name, path in required_files.items()
            if not path.exists()
        ]
        if missing:
            self.load_error = (
                f"Missing ML artifact(s): {', '.join(missing)}. "
                "Run 'python scripts/setup_models.py' from the ml-service directory to generate them."
            )
            raise RuntimeError(self.load_error)

        try:
            model = joblib.load(BEST_MODEL_PATH)
            scaler = joblib.load(SCALER_PATH)
            label_encoder = joblib.load(LABEL_ENCODER_PATH)
        except Exception as exc:
            self.load_error = f"Failed to load ML artifacts: {exc}"
            raise RuntimeError(self.load_error) from exc

        self.model = model
        self.scaler = scaler
        self.label_encoder = label_encoder
        self.load_error = None
        self.load_count += 1

    def predict(self, features: dict) -> dict:
        """Scale input features and return predicted class and probabilities."""
        if not self.is_loaded:
            reason = self.load_error or "ML model artifacts are not loaded."
            raise RuntimeError(reason)

        # Arrange features in the exact training order with column names
        input_df = pd.DataFrame(
            [[features[name] for name in FEATURE_ORDER]],
            columns=FEATURE_ORDER,
        )

        # Apply the training-fitted scaler (transform only, never fit)
        scaled_features = self.scaler.transform(input_df)

        pred_encoded = int(self.model.predict(scaled_features)[0])
        predicted_status = str(self.label_encoder.inverse_transform([pred_encoded])[0])

        confidence = None
        probabilities = None

        if hasattr(self.model, "predict_proba"):
            proba_row = self.model.predict_proba(scaled_features)[0]
            class_names = [str(name) for name in self.label_encoder.classes_]
            probabilities = {
                class_name: round(float(prob) * 100.0, 2)
                for class_name, prob in zip(class_names, proba_row)
            }
            confidence = probabilities[predicted_status]

        return {
            "network_status": predicted_status,
            "confidence": confidence,
            "probabilities": probabilities,
        }


# Shared singleton instance loaded once when FastAPI starts
model_service = ModelService()
