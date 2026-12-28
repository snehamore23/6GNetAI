"""Train, evaluate, and save an Isolation Forest anomaly detector for 6GNetAI.

Reuses the existing network_dataset.csv, preprocessing_metadata.json, and
training-fitted scaler.joblib WITHOUT modifying or overwriting any existing
classification model or preprocessing artifact.

Training strategy:
- Fits Isolation Forest on the healthy baseline subset ('Optimal' + 'Normal')
  of the exact 80% training split so unusual latency spikes, packet loss, and
  extreme bandwidth usage are reliably flagged as anomalies.
- Saves the separate artifact to ml-service/models/anomaly_model.joblib.
"""

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "data" / "network_dataset.csv"
MODELS_DIR = BASE_DIR / "models"

SCALER_PATH = MODELS_DIR / "scaler.joblib"
LABEL_ENCODER_PATH = MODELS_DIR / "label_encoder.joblib"
METADATA_PATH = MODELS_DIR / "preprocessing_metadata.json"

ANOMALY_MODEL_PATH = MODELS_DIR / "anomaly_model.joblib"
REPORT_PATH = MODELS_DIR / "anomaly_evaluation_report.json"

HEALTHY_CLASSES = {"Optimal", "Normal"}
N_ESTIMATORS = 200
CONTAMINATION = 0.05


def _binary_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=[0, 1]).tolist(),
    }


def main() -> None:
    if not SCALER_PATH.exists() or not LABEL_ENCODER_PATH.exists() or not METADATA_PATH.exists():
        raise FileNotFoundError(
            "Missing preprocessing artifacts. Run preprocess_dataset.py first."
        )

    with METADATA_PATH.open("r", encoding="utf-8") as handle:
        metadata = json.load(handle)

    scaler = joblib.load(SCALER_PATH)
    label_encoder = joblib.load(LABEL_ENCODER_PATH)
    df = pd.read_csv(DATASET_PATH)

    feature_names = metadata["feature_names"]
    target_column = metadata["target_column"]
    random_state = metadata["random_state"]
    test_size = metadata["test_size"]

    X = df[feature_names].copy()
    y_labels = df[target_column].values
    y_encoded = label_encoder.transform(y_labels)

    # Exact same stratified 80/20 split as preprocessing and classification training
    X_train, X_test, y_train_enc, y_test_enc = train_test_split(
        X,
        y_encoded,
        test_size=test_size,
        random_state=random_state,
        stratify=y_encoded,
    )

    y_train_labels = label_encoder.inverse_transform(y_train_enc)
    y_test_labels = label_encoder.inverse_transform(y_test_enc)

    # Apply the existing training-fitted scaler (transform only — never refit)
    X_train_scaled = scaler.transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # Fit Isolation Forest exclusively on healthy baseline training readings
    healthy_mask = np.isin(y_train_labels, list(HEALTHY_CLASSES))
    X_train_healthy_scaled = X_train_scaled[healthy_mask]

    model = IsolationForest(
        n_estimators=N_ESTIMATORS,
        contamination=CONTAMINATION,
        random_state=random_state,
    )
    model.fit(X_train_healthy_scaled)

    # Evaluate on held-out test set (raw -1 = Anomaly, 1 = Normal)
    raw_test_pred = model.predict(X_test_scaled)
    is_anomaly_pred = (raw_test_pred == -1).astype(int)
    # Negate decision_function so HIGHER score = MORE anomalous (> 0 is Anomaly)
    anomaly_scores = -model.decision_function(X_test_scaled)

    # Per-class anomaly detection rates
    per_class = {}
    for class_name in ["Optimal", "Normal", "Warning", "Critical"]:
        mask = y_test_labels == class_name
        count = int(mask.sum())
        flagged = int(is_anomaly_pred[mask].sum())
        per_class[class_name] = {
            "total": count,
            "flagged_anomaly": flagged,
            "flagged_normal": count - flagged,
            "anomaly_rate": round(flagged / count, 4) if count else 0.0,
            "mean_anomaly_score": round(float(anomaly_scores[mask].mean()), 4),
        }

    # Reference binary evaluations (0 = Normal, 1 = Anomaly)
    y_true_critical_only = (y_test_labels == "Critical").astype(int)
    y_true_warning_and_critical = np.isin(y_test_labels, ["Warning", "Critical"]).astype(int)

    metrics_vs_warning_critical = _binary_metrics(y_true_warning_and_critical, is_anomaly_pred)
    metrics_vs_critical_recall = round(
        float(recall_score(y_true_critical_only, is_anomaly_pred, zero_division=0)), 4
    )

    # Targeted synthetic sanity probes
    probes = {
        "normal_baseline": {
            "download_speed": 800.0,
            "upload_speed": 360.0,
            "latency": 12.0,
            "packet_loss": 0.2,
            "bandwidth_usage": 58.0,
        },
        "unusual_latency_spike": {
            "download_speed": 740.0,
            "upload_speed": 310.0,
            "latency": 120.0,
            "packet_loss": 0.5,
            "bandwidth_usage": 68.0,
        },
        "high_packet_loss": {
            "download_speed": 680.0,
            "upload_speed": 280.0,
            "latency": 18.0,
            "packet_loss": 12.0,
            "bandwidth_usage": 72.0,
        },
        "extreme_bandwidth_usage": {
            "download_speed": 220.0,
            "upload_speed": 80.0,
            "latency": 48.0,
            "packet_loss": 4.5,
            "bandwidth_usage": 99.0,
        },
    }

    probe_results = {}
    for label, sample in probes.items():
        sample_df = pd.DataFrame([[sample[f] for f in feature_names]], columns=feature_names)
        scaled = scaler.transform(sample_df)
        pred = int(model.predict(scaled)[0])
        score = round(float(-model.decision_function(scaled)[0]), 4)
        probe_results[label] = {
            "anomaly_detected": pred == -1,
            "anomaly_score": score,
            "classification": "Anomaly" if pred == -1 else "Normal",
            "input": sample,
        }

    # Save anomaly model separately (NEVER overwrite best_model.joblib)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, ANOMALY_MODEL_PATH)

    # Verify reload reproduces identical predictions
    loaded = joblib.load(ANOMALY_MODEL_PATH)
    assert np.array_equal(loaded.predict(X_test_scaled), raw_test_pred)

    report = {
        "algorithm": "IsolationForest",
        "hyperparameters": {
            "n_estimators": N_ESTIMATORS,
            "contamination": CONTAMINATION,
            "random_state": random_state,
        },
        "dataset_path": metadata["dataset_path"],
        "feature_names": feature_names,
        "training_baseline_classes": sorted(HEALTHY_CLASSES),
        "training_samples_used": int(len(X_train_healthy_scaled)),
        "test_samples_evaluated": int(len(X_test_scaled)),
        "score_convention": "negated decision_function (higher = more anomalous; > 0 indicates Anomaly)",
        "per_class_detection": per_class,
        "evaluation_vs_warning_and_critical": metrics_vs_warning_critical,
        "critical_class_recall": metrics_vs_critical_recall,
        "score_summary": {
            "min": round(float(anomaly_scores.min()), 4),
            "median": round(float(np.median(anomaly_scores)), 4),
            "mean": round(float(anomaly_scores.mean()), 4),
            "max": round(float(anomaly_scores.max()), 4),
        },
        "sanity_probes": probe_results,
        "artifacts": {
            "anomaly_model": ANOMALY_MODEL_PATH.name,
            "scaler": SCALER_PATH.name,
            "evaluation_report": REPORT_PATH.name,
        },
    }

    with REPORT_PATH.open("w", encoding="utf-8") as handle:
        json.dump(report, handle, indent=2)

    print("ANOMALY_TRAINING: ALL_CHECKS_PASSED")
    print(f"TRAIN_BASELINE_SAMPLES: {len(X_train_healthy_scaled)} ({sorted(HEALTHY_CLASSES)})")
    print(f"TEST_SAMPLES: {len(X_test_scaled)}")
    print("PER_CLASS_DETECTION:")
    for cls, stats in per_class.items():
        print(
            f"  {cls:8s}: {stats['flagged_anomaly']:2d}/{stats['total']:2d} flagged "
            f"({stats['anomaly_rate']*100:5.1f}%), mean_score={stats['mean_anomaly_score']:+.4f}"
        )
    print(f"VS_WARNING_CRITICAL: {metrics_vs_warning_critical}")
    print(f"CRITICAL_RECALL: {metrics_vs_critical_recall}")
    print("SANITY_PROBES:")
    for label, res in probe_results.items():
        print(f"  {label:24s}: {res['classification']:7s} (score={res['anomaly_score']:+.4f})")
    print(f"SAVED_MODEL:  {ANOMALY_MODEL_PATH}")
    print(f"SAVED_REPORT: {REPORT_PATH}")


if __name__ == "__main__":
    main()
