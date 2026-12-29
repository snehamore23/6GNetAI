"""Anomaly detection model loading and inference service for 6GNetAI.

Loads the separate Isolation Forest anomaly model (anomaly_model.joblib) and
the existing training-fitted StandardScaler (scaler.joblib) once at startup.
"""

from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd

from app.services.model_service import FEATURE_ORDER

MODELS_DIR = Path(__file__).resolve().parent.parent.parent / "models"
ANOMALY_MODEL_PATH = MODELS_DIR / "anomaly_model.joblib"
SCALER_PATH = MODELS_DIR / "scaler.joblib"


class AnomalyService:
    """Manages single-load access to the Isolation Forest anomaly detector."""

    def __init__(self) -> None:
        self.model = None
        self.scaler = None
        self.load_count = 0
        self.load_error: str | None = None

    @property
    def is_loaded(self) -> bool:
        return self.model is not None and self.scaler is not None

    def load_artifacts(self) -> None:
        """Load saved anomaly detection model and scaler once."""
        if self.is_loaded:
            return

        required_files = {
            "anomaly_model": ANOMALY_MODEL_PATH,
            "scaler": SCALER_PATH,
        }

        missing = [
            f"{name} ({path.name})"
            for name, path in required_files.items()
            if not path.exists()
        ]
        if missing:
            self.load_error = (
                f"Missing anomaly ML artifact(s): {', '.join(missing)}. "
                "Run 'python scripts/setup_models.py' from the ml-service directory to generate them."
            )
            raise RuntimeError(self.load_error)

        try:
            model = joblib.load(ANOMALY_MODEL_PATH)
            scaler = joblib.load(SCALER_PATH)
        except Exception as exc:
            self.load_error = f"Failed to load anomaly ML artifacts: {exc}"
            raise RuntimeError(self.load_error) from exc

        self.model = model
        self.scaler = scaler
        self.load_error = None
        self.load_count += 1

    def detect(self, features: dict) -> dict:
        """Score input metrics and classify as 'Normal' or 'Anomaly'.

        Score convention: negated IsolationForest.decision_function so that
        higher values indicate more anomalous behavior (> 0 => Anomaly).
        """
        if not self.is_loaded:
            reason = self.load_error or "Anomaly detection model artifacts are not loaded."
            raise RuntimeError(reason)

        input_df = pd.DataFrame(
            [[features[name] for name in FEATURE_ORDER]],
            columns=FEATURE_ORDER,
        )

        # Apply existing training-fitted scaler (transform only — never fit)
        scaled_features = self.scaler.transform(input_df)

        raw_pred = int(self.model.predict(scaled_features)[0])
        anomaly_detected = raw_pred == -1
        anomaly_score = round(float(-self.model.decision_function(scaled_features)[0]), 4)
        classification = "Anomaly" if anomaly_detected else "Normal"

        return {
            "anomaly_detected": anomaly_detected,
            "anomaly_score": anomaly_score,
            "classification": classification,
            "timestamp": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        }


# Shared singleton instance loaded once when FastAPI starts
anomaly_service = AnomalyService()
