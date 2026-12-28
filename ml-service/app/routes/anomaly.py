"""Anomaly detection API route for identifying unusual network behavior."""

from fastapi import APIRouter, HTTPException, status

from app.schemas.anomaly import AnomalyDetectionResponse
from app.schemas.prediction import PredictionRequest
from app.services.anomaly_service import anomaly_service

router = APIRouter(prefix="/api", tags=["Anomaly Detection"])


@router.post("/anomaly-detection", response_model=AnomalyDetectionResponse)
def detect_network_anomaly(payload: PredictionRequest):
    """Detect whether five validated network metrics represent an anomaly."""
    try:
        result = anomaly_service.detect(payload.model_dump())
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return AnomalyDetectionResponse(
        success=True,
        anomaly_detected=result["anomaly_detected"],
        anomaly_score=result["anomaly_score"],
        classification=result["classification"],
        input=payload,
        timestamp=result["timestamp"],
    )
