from fastapi import APIRouter, Response, status

from app.services.anomaly_service import anomaly_service
from app.services.model_service import model_service

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
def health_check():
    """Liveness check confirming the FastAPI process is running."""
    return {
        "status": "ok",
        "service": "6GNetAI ML Service",
        "message": "ML service is running",
    }


@router.get("/ready")
def readiness_check(response: Response):
    """Readiness check verifying both required ML models loaded successfully."""
    classification_ready = model_service.is_loaded
    anomaly_ready = anomaly_service.is_loaded
    all_ready = classification_ready and anomaly_ready

    models_status = {
        "classification": {"loaded": classification_ready},
        "anomaly_detection": {"loaded": anomaly_ready},
    }

    if not classification_ready and model_service.load_error:
        models_status["classification"]["error"] = model_service.load_error
    if not anomaly_ready and anomaly_service.load_error:
        models_status["anomaly_detection"]["error"] = anomaly_service.load_error

    if not all_ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {
            "status": "not_ready",
            "service": "6GNetAI ML Service",
            "models": models_status,
            "message": (
                "One or more ML models are not loaded. "
                "Run 'python scripts/setup_models.py' from the ml-service directory."
            ),
        }

    return {
        "status": "ready",
        "service": "6GNetAI ML Service",
        "models": models_status,
    }
