"""Automated pytest suite for the 6GNetAI Python ML Service."""

import subprocess
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

ML_ROOT = Path(__file__).resolve().parent.parent
if str(ML_ROOT) not in sys.path:
    sys.path.insert(0, str(ML_ROOT))

from app.main import app  # noqa: E402
from app.services import anomaly_service as anomaly_module  # noqa: E402
from app.services import model_service as model_module  # noqa: E402
from app.services.anomaly_service import AnomalyService  # noqa: E402
from app.services.model_service import ModelService  # noqa: E402

SAMPLE_NORMAL = {
    "download_speed": 750,
    "upload_speed": 350,
    "latency": 15,
    "packet_loss": 0.5,
    "bandwidth_usage": 70,
}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_health_liveness_returns_ok(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {
        "status": "ok",
        "service": "6GNetAI ML Service",
        "message": "ML service is running",
    }


def test_readiness_returns_ready_when_models_loaded(client):
    res = client.get("/api/ready")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ready"
    assert body["models"]["classification"]["loaded"] is True
    assert body["models"]["anomaly_detection"]["loaded"] is True


def test_readiness_returns_503_when_model_not_loaded(client, monkeypatch):
    monkeypatch.setattr(model_module.model_service, "model", None)
    monkeypatch.setattr(model_module.model_service, "load_error", "Missing best_model.joblib")

    res = client.get("/api/ready")
    assert res.status_code == 503
    body = res.json()
    assert body["status"] == "not_ready"
    assert body["models"]["classification"]["loaded"] is False
    assert "setup_models.py" in body["message"]


@pytest.mark.parametrize(
    "expected_status,payload",
    [
        ("Optimal", {"download_speed": 930, "upload_speed": 450, "latency": 7, "packet_loss": 0.05, "bandwidth_usage": 42}),
        ("Normal", {"download_speed": 740, "upload_speed": 320, "latency": 16, "packet_loss": 0.5, "bandwidth_usage": 69}),
        ("Warning", {"download_speed": 540, "upload_speed": 210, "latency": 28, "packet_loss": 1.9, "bandwidth_usage": 83}),
        ("Critical", {"download_speed": 250, "upload_speed": 95, "latency": 52, "packet_loss": 5.0, "bandwidth_usage": 94}),
    ],
)
def test_classification_decodes_all_four_classes(client, expected_status, payload):
    res = client.post("/api/predict", json=payload)
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    pred = body["prediction"]
    assert pred["network_status"] == expected_status
    assert pred["confidence"] == pred["probabilities"][expected_status]
    prob_sum = sum(pred["probabilities"].values())
    assert 99.9 <= prob_sum <= 100.1
    assert body["input"] == payload


def test_anomaly_detection_normal_and_anomalous(client):
    norm = client.post("/api/anomaly-detection", json={
        "download_speed": 800,
        "upload_speed": 360,
        "latency": 12,
        "packet_loss": 0.2,
        "bandwidth_usage": 58,
    })
    assert norm.status_code == 200
    n_body = norm.json()
    assert n_body["success"] is True
    assert n_body["anomaly_detected"] is False
    assert n_body["classification"] == "Normal"
    assert n_body["anomaly_score"] <= 0
    assert "timestamp" in n_body

    anom = client.post("/api/anomaly-detection", json={
        "download_speed": 220,
        "upload_speed": 80,
        "latency": 48,
        "packet_loss": 4.5,
        "bandwidth_usage": 99,
    })
    assert anom.status_code == 200
    a_body = anom.json()
    assert a_body["success"] is True
    assert a_body["anomaly_detected"] is True
    assert a_body["classification"] == "Anomaly"
    assert a_body["anomaly_score"] > 0


@pytest.mark.parametrize(
    "endpoint",
    ["/api/predict", "/api/anomaly-detection"],
)
@pytest.mark.parametrize(
    "bad_payload",
    [
        {"download_speed": 750, "upload_speed": 350, "latency": 15, "packet_loss": 0.5},
        {**SAMPLE_NORMAL, "download_speed": -1},
        {**SAMPLE_NORMAL, "upload_speed": -5},
        {**SAMPLE_NORMAL, "latency": 0},
        {**SAMPLE_NORMAL, "latency": -3},
        {**SAMPLE_NORMAL, "packet_loss": 101},
        {**SAMPLE_NORMAL, "bandwidth_usage": -2},
        {**SAMPLE_NORMAL, "download_speed": "fast"},
        {**SAMPLE_NORMAL, "latency": True},
    ],
)
def test_invalid_inputs_return_422(client, endpoint, bad_payload):
    res = client.post(endpoint, json=bad_payload)
    assert res.status_code == 422


def test_nan_and_infinity_return_clean_422(client):
    for raw in [
        b'{"download_speed": NaN, "upload_speed": 350, "latency": 15, "packet_loss": 0.5, "bandwidth_usage": 70}',
        b'{"download_speed": 750, "upload_speed": Infinity, "latency": 15, "packet_loss": 0.5, "bandwidth_usage": 70}',
    ]:
        res = client.post(
            "/api/predict",
            content=raw,
            headers={"Content-Type": "application/json"},
        )
        assert res.status_code == 422


def test_single_load_and_missing_artifact_errors(tmp_path, monkeypatch):
    # Single-load guarantee
    ms = ModelService()
    ms.load_artifacts()
    assert ms.load_count == 1
    ms.load_artifacts()
    assert ms.load_count == 1

    asvc = AnomalyService()
    asvc.load_artifacts()
    assert asvc.load_count == 1
    asvc.load_artifacts()
    assert asvc.load_count == 1

    # Missing artifact errors include actionable setup command
    missing_file = tmp_path / "does_not_exist.joblib"
    monkeypatch.setattr(model_module, "BEST_MODEL_PATH", missing_file)
    broken_ms = ModelService()
    with pytest.raises(RuntimeError, match="setup_models.py"):
        broken_ms.load_artifacts()

    monkeypatch.setattr(anomaly_module, "ANOMALY_MODEL_PATH", missing_file)
    broken_asvc = AnomalyService()
    with pytest.raises(RuntimeError, match="setup_models.py"):
        broken_asvc.load_artifacts()


def test_setup_models_check_passes():
    result = subprocess.run(
        [sys.executable, "scripts/setup_models.py", "--check"],
        cwd=str(ML_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0
    assert "ARTIFACTS_READY" in result.stdout
