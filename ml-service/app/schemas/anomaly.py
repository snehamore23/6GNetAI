"""Request and response schemas for network anomaly detection."""

from pydantic import BaseModel

from app.schemas.prediction import PredictionRequest


class AnomalyDetectionResponse(BaseModel):
    """Standard JSON response returned by POST /api/anomaly-detection."""

    success: bool
    anomaly_detected: bool
    anomaly_score: float
    classification: str
    input: PredictionRequest
    timestamp: str
