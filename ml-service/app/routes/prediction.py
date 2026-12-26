"""Prediction API route for classifying network conditions."""

from fastapi import APIRouter, HTTPException, status

from app.schemas.prediction import (
    PredictionRequest,
    PredictionResponse,
    PredictionResult,
)
from app.services.model_service import model_service

router = APIRouter(prefix="/api", tags=["Prediction"])


@router.post("/predict", response_model=PredictionResponse)
def predict_network_status(payload: PredictionRequest):
    """Predict network condition from five validated network metrics."""
    try:
        result = model_service.predict(payload.model_dump())
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return PredictionResponse(
        success=True,
        prediction=PredictionResult(**result),
        input=payload,
    )
