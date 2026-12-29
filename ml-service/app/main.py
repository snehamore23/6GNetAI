import logging
import math
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.routes.anomaly import router as anomaly_router
from app.routes.health import router as health_router
from app.routes.prediction import router as prediction_router
from app.services.anomaly_service import anomaly_service
from app.services.model_service import model_service

logger = logging.getLogger(__name__)

DEFAULT_ORIGINS = "http://localhost:5173,http://localhost:5000"
allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", DEFAULT_ORIGINS).split(",")
    if origin.strip()
]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Load classification and anomaly ML artifacts once during startup."""
    try:
        model_service.load_artifacts()
        logger.info("ML artifacts loaded successfully (load_count=%d).", model_service.load_count)
    except RuntimeError as exc:
        logger.error("ML artifacts could not be loaded at startup: %s", exc)

    try:
        anomaly_service.load_artifacts()
        logger.info(
            "Anomaly model artifacts loaded successfully (load_count=%d).",
            anomaly_service.load_count,
        )
    except RuntimeError as exc:
        logger.error("Anomaly model artifacts could not be loaded at startup: %s", exc)

    if not model_service.is_loaded or not anomaly_service.is_loaded:
        logger.error(
            "One or more ML artifacts are missing or unreadable. "
            "From the ml-service directory, run: python scripts/setup_models.py"
        )
    yield


app = FastAPI(
    title="6GNetAI ML Service",
    description="Python FastAPI service for 6GNetAI network condition prediction.",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def _sanitize_json_value(value):
    """Make validation error details (NaN/Infinity, ValueError) valid JSON."""
    if isinstance(value, float) and not math.isfinite(value):
        return str(value)
    if isinstance(value, BaseException):
        return str(value)
    if isinstance(value, dict):
        return {k: _sanitize_json_value(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_sanitize_json_value(v) for v in value]
    return value


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    """Ensure validation errors (including NaN/Infinity inputs) return clean HTTP 422 JSON."""
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content={"detail": _sanitize_json_value(exc.errors())},
    )


# Register API routes
app.include_router(health_router)
app.include_router(prediction_router)
app.include_router(anomaly_router)
