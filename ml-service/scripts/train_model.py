"""Train, evaluate, compare, and save ML models for 6GNetAI.

Reuses the exact stratified 80/20 split and saved preprocessing artifacts from
ml-service/models/ without fitting a new scaler or changing the split.
"""

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "data" / "network_dataset.csv"
MODELS_DIR = BASE_DIR / "models"

SCALER_PATH = MODELS_DIR / "scaler.joblib"
LABEL_ENCODER_PATH = MODELS_DIR / "label_encoder.joblib"
METADATA_PATH = MODELS_DIR / "preprocessing_metadata.json"

BEST_MODEL_PATH = MODELS_DIR / "best_model.joblib"
REPORT_PATH = MODELS_DIR / "model_evaluation_report.json"


def load_prepared_data():
    """Load saved preprocessing artifacts and reproduce the exact train/test split."""
    if not METADATA_PATH.exists():
        raise FileNotFoundError(f"Missing preprocessing metadata: {METADATA_PATH}")
    if not SCALER_PATH.exists() or not LABEL_ENCODER_PATH.exists():
        raise FileNotFoundError(
            "Missing scaler.joblib or label_encoder.joblib. Run preprocess_dataset.py first."
        )

    with METADATA_PATH.open("r", encoding="utf-8") as handle:
        metadata = json.load(handle)

    scaler = joblib.load(SCALER_PATH)
    label_encoder = joblib.load(LABEL_ENCODER_PATH)

    df = pd.read_csv(DATASET_PATH)
    feature_names = metadata["feature_names"]
    target_column = metadata["target_column"]
    test_size = metadata["test_size"]
    random_state = metadata["random_state"]

    X = df[feature_names].copy()
    y_encoded = label_encoder.transform(df[target_column])

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y_encoded,
        test_size=test_size,
        random_state=random_state,
        stratify=y_encoded,
    )

    # Apply the ALREADY FITTED training scaler (never fit a new scaler here)
    X_train_scaled = scaler.transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # Verify exact match with the saved preprocessing metadata
    assert len(X_train_scaled) == metadata["train_samples"]
    assert len(X_test_scaled) == metadata["test_samples"]
    assert np.allclose(X_train_scaled.mean(axis=0), 0.0, atol=1e-10)
    assert np.allclose(X_train_scaled.std(axis=0), 1.0, atol=1e-10)

    return X_train_scaled, X_test_scaled, y_train, y_test, scaler, label_encoder, metadata


def build_models(random_state: int) -> dict:
    """Create the three candidate classification models."""
    return {
        "Random Forest": RandomForestClassifier(
            n_estimators=200,
            random_state=random_state,
        ),
        "Decision Tree": DecisionTreeClassifier(
            random_state=random_state,
        ),
        "Logistic Regression": LogisticRegression(
            max_iter=1000,
            random_state=random_state,
        ),
    }


def evaluate_model(model, X_test_scaled, y_test, class_names: list[str]) -> tuple[dict, np.ndarray]:
    """Compute evaluation metrics, confusion matrix, and classification report."""
    y_pred = model.predict(X_test_scaled)
    labels = list(range(len(class_names)))

    metrics = {
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "precision_macro": round(
            float(precision_score(y_test, y_pred, average="macro", zero_division=0)), 4
        ),
        "precision_weighted": round(
            float(precision_score(y_test, y_pred, average="weighted", zero_division=0)), 4
        ),
        "recall_macro": round(
            float(recall_score(y_test, y_pred, average="macro", zero_division=0)), 4
        ),
        "recall_weighted": round(
            float(recall_score(y_test, y_pred, average="weighted", zero_division=0)), 4
        ),
        "f1_macro": round(
            float(f1_score(y_test, y_pred, average="macro", zero_division=0)), 4
        ),
        "f1_weighted": round(
            float(f1_score(y_test, y_pred, average="weighted", zero_division=0)), 4
        ),
        "confusion_matrix": confusion_matrix(y_test, y_pred, labels=labels).tolist(),
        "classification_report": classification_report(
            y_test,
            y_pred,
            labels=labels,
            target_names=class_names,
            output_dict=True,
            zero_division=0,
        ),
    }

    return metrics, y_pred


def main() -> None:
    (
        X_train_scaled,
        X_test_scaled,
        y_train,
        y_test,
        _scaler,
        label_encoder,
        metadata,
    ) = load_prepared_data()

    class_names = [str(name) for name in label_encoder.classes_]
    random_state = metadata["random_state"]
    models = build_models(random_state)

    results = {}
    fitted_models = {}
    predictions = {}

    for name, model in models.items():
        model.fit(X_train_scaled, y_train)
        metrics, y_pred = evaluate_model(model, X_test_scaled, y_test, class_names)
        assert set(np.unique(y_test)) == set(range(len(class_names)))
        results[name] = metrics
        fitted_models[name] = model
        predictions[name] = y_pred

    # Select best model primarily by macro F1-score (ties broken by accuracy, recall_macro)
    best_model_name = max(
        results,
        key=lambda name: (
            results[name]["f1_macro"],
            results[name]["accuracy"],
            results[name]["recall_macro"],
        ),
    )
    best_model = fitted_models[best_model_name]
    best_metrics = results[best_model_name]

    # Save the selected best model
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(best_model, BEST_MODEL_PATH)

    # Verify saved model reloads identically and decodes to the expected class names
    loaded_model = joblib.load(BEST_MODEL_PATH)
    reloaded_pred = loaded_model.predict(X_test_scaled)
    assert np.array_equal(reloaded_pred, predictions[best_model_name])

    decoded_sample = label_encoder.inverse_transform(reloaded_pred[:5]).tolist()
    expected_sample = label_encoder.inverse_transform(y_test[:5]).tolist()
    assert all(label in class_names for label in decoded_sample)

    report = {
        "dataset_path": metadata["dataset_path"],
        "class_names": class_names,
        "class_mapping": metadata["class_mapping"],
        "train_samples": metadata["train_samples"],
        "test_samples": metadata["test_samples"],
        "test_size": metadata["test_size"],
        "stratified": metadata["stratified"],
        "random_state": random_state,
        "selection_criterion": "f1_macro (tie-breakers: accuracy, recall_macro)",
        "selected_model": {
            "name": best_model_name,
            "accuracy": best_metrics["accuracy"],
            "f1_macro": best_metrics["f1_macro"],
            "f1_weighted": best_metrics["f1_weighted"],
            "precision_macro": best_metrics["precision_macro"],
            "recall_macro": best_metrics["recall_macro"],
            "artifact": BEST_MODEL_PATH.name,
        },
        "models": results,
        "artifacts": {
            "best_model": BEST_MODEL_PATH.name,
            "evaluation_report": REPORT_PATH.name,
            "scaler": SCALER_PATH.name,
            "label_encoder": LABEL_ENCODER_PATH.name,
            "preprocessing_metadata": METADATA_PATH.name,
        },
    }

    with REPORT_PATH.open("w", encoding="utf-8") as handle:
        json.dump(report, handle, indent=2)

    print("TRAINING_STATUS: ALL_CHECKS_PASSED")
    print(f"CLASSES: {class_names}")
    print(f"MODEL_COMPARISON:")
    for name, metrics in results.items():
        print(
            f"  {name:20s} | acc={metrics['accuracy']:.4f} | "
            f"prec_macro={metrics['precision_macro']:.4f} | "
            f"rec_macro={metrics['recall_macro']:.4f} | "
            f"f1_macro={metrics['f1_macro']:.4f} | "
            f"f1_weighted={metrics['f1_weighted']:.4f}"
        )

    print(f"\nSELECTED_BEST_MODEL: {best_model_name} (f1_macro={best_metrics['f1_macro']:.4f})")
    print(f"RELOAD_CHECK: PASSED (predictions match 100%)")
    print(f"SAMPLE_DECODED_PREDICTIONS: {decoded_sample}")
    print(f"SAMPLE_ACTUAL_LABELS:       {expected_sample}")
    print(f"\nSAVED_BEST_MODEL: {BEST_MODEL_PATH}")
    print(f"SAVED_REPORT:     {REPORT_PATH}")


if __name__ == "__main__":
    main()
