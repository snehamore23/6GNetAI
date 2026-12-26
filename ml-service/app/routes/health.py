from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
def health_check():
    """Return service status to confirm the ML API is running."""
    return {
        "status": "ok",
        "service": "6GNetAI ML Service",
        "message": "ML service is running",
    }
