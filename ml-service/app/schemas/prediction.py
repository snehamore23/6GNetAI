"""Request and response schemas for network condition prediction."""

from pydantic import BaseModel, Field, field_validator


class PredictionRequest(BaseModel):
    """Input network metrics required for condition prediction."""

    download_speed: float = Field(
        ...,
        ge=0,
        allow_inf_nan=False,
        description="Download speed in Mbps (must be >= 0).",
    )
    upload_speed: float = Field(
        ...,
        ge=0,
        allow_inf_nan=False,
        description="Upload speed in Mbps (must be >= 0).",
    )
    latency: float = Field(
        ...,
        gt=0,
        allow_inf_nan=False,
        description="Network latency in ms (must be > 0).",
    )
    packet_loss: float = Field(
        ...,
        ge=0,
        le=100,
        allow_inf_nan=False,
        description="Packet loss percentage (0 to 100).",
    )
    bandwidth_usage: float = Field(
        ...,
        ge=0,
        le=100,
        allow_inf_nan=False,
        description="Bandwidth usage percentage (0 to 100).",
    )

    @field_validator(
        "download_speed",
        "upload_speed",
        "latency",
        "packet_loss",
        "bandwidth_usage",
        mode="before",
    )
    @classmethod
    def reject_booleans(cls, value):
        if isinstance(value, bool):
            raise ValueError("Boolean values are not allowed; provide a number.")
        return value


class PredictionResult(BaseModel):
    """Predicted network condition and model confidence."""

    network_status: str
    confidence: float | None = None
    probabilities: dict[str, float] | None = None


class PredictionResponse(BaseModel):
    """Standard JSON response returned by POST /api/predict."""

    success: bool
    prediction: PredictionResult
    input: PredictionRequest
