"""Reusable data preprocessing pipeline for the 6GNetAI network dataset.

Loads ml-service/data/network_dataset.csv, validates its schema and values,
splits into stratified 80/20 train/test sets, scales features with StandardScaler
(fit only on training data to avoid data leakage), encodes target labels with
LabelEncoder, and saves reusable artifacts under ml-service/models/.
"""

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "data" / "network_dataset.csv"
MODELS_DIR = BASE_DIR / "models"

SCALER_PATH = MODELS_DIR / "scaler.joblib"
LABEL_ENCODER_PATH = MODELS_DIR / "label_encoder.joblib"
METADATA_PATH = MODELS_DIR / "preprocessing_metadata.json"

FEATURE_NAMES = [
    "download_speed",
    "upload_speed",
    "latency",
    "packet_loss",
    "bandwidth_usage",
]
TARGET_COLUMN = "network_status"
EXPECTED_CLASSES = {"Optimal", "Normal", "Warning", "Critical"}
TEST_SIZE = 0.2
RANDOM_STATE = 42


def load_and_validate_dataset(csv_path: Path = DATASET_PATH) -> pd.DataFrame:
    """Load the dataset CSV and validate schema, values, and class labels."""
    if not csv_path.exists():
        raise FileNotFoundError(f"Dataset not found at: {csv_path}")

    df = pd.read_csv(csv_path)

    expected_cols = FEATURE_NAMES + [TARGET_COLUMN]
    missing_cols = [col for col in expected_cols if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Missing required columns: {missing_cols}")

    if int(df.isna().sum().sum()) > 0:
        raise ValueError("Dataset contains missing (NaN) values.")

    for col in FEATURE_NAMES:
        if not pd.api.types.is_numeric_dtype(df[col]):
            raise ValueError(f"Feature '{col}' must be numeric.")
        if not np.isfinite(df[col]).all():
            raise ValueError(f"Feature '{col}' contains non-finite values.")

    if not (df["download_speed"] >= 0).all() or not (df["upload_speed"] >= 0).all():
        raise ValueError("Speed features must be non-negative.")
    if not (df["latency"] > 0).all():
        raise ValueError("Latency must be strictly positive.")
    if not df["packet_loss"].between(0, 100).all():
        raise ValueError("packet_loss must be between 0 and 100.")
    if not df["bandwidth_usage"].between(0, 100).all():
        raise ValueError("bandwidth_usage must be between 0 and 100.")

    actual_classes = set(df[TARGET_COLUMN].unique())
    if actual_classes != EXPECTED_CLASSES:
        raise ValueError(
            f"Unexpected target classes. Expected {sorted(EXPECTED_CLASSES)}, "
            f"got {sorted(actual_classes)}."
        )

    return df


def _class_counts(encoded_labels: np.ndarray, label_encoder: LabelEncoder) -> dict:
    """Return a readable {class_name: count} mapping for encoded labels."""
    counts = {}
    for index, class_name in enumerate(label_encoder.classes_):
        counts[str(class_name)] = int(np.sum(encoded_labels == index))
    return counts


def preprocess_data(
    csv_path: Path = DATASET_PATH,
    test_size: float = TEST_SIZE,
    random_state: int = RANDOM_STATE,
):
    """Run the full leak-free preprocessing pipeline and return prepared artifacts."""
    df = load_and_validate_dataset(csv_path)

    # Separate input features (X) from target label (y)
    X = df[FEATURE_NAMES].copy()
    y = df[TARGET_COLUMN].copy()

    # Encode categorical target labels into integers (0..3)
    label_encoder = LabelEncoder()
    y_encoded = label_encoder.fit_transform(y)

    # Stratified 80/20 split preserves class proportions in both sets
    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y_encoded,
        test_size=test_size,
        random_state=random_state,
        stratify=y_encoded,
    )

    # Fit StandardScaler ONLY on training data to prevent data leakage
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # Verify outputs
    assert X_train_scaled.shape[1] == len(FEATURE_NAMES)
    assert X_test_scaled.shape[1] == len(FEATURE_NAMES)
    assert np.isfinite(X_train_scaled).all()
    assert np.isfinite(X_test_scaled).all()
    assert set(np.unique(y_train)) == set(range(len(label_encoder.classes_)))
    assert set(np.unique(y_test)) == set(range(len(label_encoder.classes_)))
    assert np.allclose(X_train_scaled.mean(axis=0), 0.0, atol=1e-10)
    assert np.allclose(X_train_scaled.std(axis=0), 1.0, atol=1e-10)

    class_mapping = {
        str(name): int(index) for index, name in enumerate(label_encoder.classes_)
    }
    inverse_class_mapping = {
        str(index): str(name) for index, name in enumerate(label_encoder.classes_)
    }

    metadata = {
        "dataset_path": str(csv_path.relative_to(BASE_DIR)).replace("\\", "/"),
        "feature_names": FEATURE_NAMES,
        "target_column": TARGET_COLUMN,
        "class_mapping": class_mapping,
        "inverse_class_mapping": inverse_class_mapping,
        "total_samples": int(len(df)),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "test_size": test_size,
        "stratified": True,
        "random_state": random_state,
        "class_distribution": {
            "train": _class_counts(y_train, label_encoder),
            "test": _class_counts(y_test, label_encoder),
        },
        "scaler": {
            "type": "StandardScaler",
            "fit_on": "training_set_only",
            "feature_means": {
                name: round(float(mean), 6)
                for name, mean in zip(FEATURE_NAMES, scaler.mean_)
            },
            "feature_stds": {
                name: round(float(std), 6)
                for name, std in zip(FEATURE_NAMES, scaler.scale_)
            },
        },
        "artifacts": {
            "scaler": SCALER_PATH.name,
            "label_encoder": LABEL_ENCODER_PATH.name,
            "metadata": METADATA_PATH.name,
        },
    }

    return X_train_scaled, X_test_scaled, y_train, y_test, scaler, label_encoder, metadata


def save_artifacts(scaler, label_encoder, metadata) -> None:
    """Save fitted preprocessors and metadata under ml-service/models/."""
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(scaler, SCALER_PATH)
    joblib.dump(label_encoder, LABEL_ENCODER_PATH)
    with METADATA_PATH.open("w", encoding="utf-8") as handle:
        json.dump(metadata, handle, indent=2)


def main() -> None:
    (
        X_train_scaled,
        X_test_scaled,
        y_train,
        y_test,
        scaler,
        label_encoder,
        metadata,
    ) = preprocess_data()

    save_artifacts(scaler, label_encoder, metadata)

    # Reload saved artifacts to confirm they deserialize cleanly and match
    loaded_scaler = joblib.load(SCALER_PATH)
    loaded_encoder = joblib.load(LABEL_ENCODER_PATH)
    assert np.allclose(loaded_scaler.mean_, scaler.mean_)
    assert list(loaded_encoder.classes_) == list(label_encoder.classes_)

    print("PREPROCESSING_STATUS: ALL_CHECKS_PASSED")
    print(f"TRAIN_SHAPE: {X_train_scaled.shape}")
    print(f"TEST_SHAPE: {X_test_scaled.shape}")
    print(f"CLASS_MAPPING: {metadata['class_mapping']}")
    print(f"TRAIN_CLASS_COUNTS: {metadata['class_distribution']['train']}")
    print(f"TEST_CLASS_COUNTS: {metadata['class_distribution']['test']}")

    print("\nSCALED_TRAIN_STATS (expected mean ~ 0, std ~ 1):")
    for idx, name in enumerate(FEATURE_NAMES):
        mean = X_train_scaled[:, idx].mean()
        std = X_train_scaled[:, idx].std()
        print(f"  {name:16s}: mean={mean:+.2e}, std={std:.6f}")

    print("\nSCALED_TEST_STATS (transformed using training-fitted scaler):")
    for idx, name in enumerate(FEATURE_NAMES):
        mean = X_test_scaled[:, idx].mean()
        std = X_test_scaled[:, idx].std()
        print(f"  {name:16s}: mean={mean:+.4f}, std={std:.4f}")

    print("\nSAVED_ARTIFACTS:")
    print(f"  {SCALER_PATH}")
    print(f"  {LABEL_ENCODER_PATH}")
    print(f"  {METADATA_PATH}")


if __name__ == "__main__":
    main()
