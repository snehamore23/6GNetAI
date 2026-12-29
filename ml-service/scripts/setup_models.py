"""One-command setup script to generate all 6GNetAI ML artifacts in order.

Why this script exists:
    Generated *.joblib model binaries are intentionally excluded from Git.
    On a fresh clone, run this script from the ml-service directory to rebuild
    every required artifact using the existing dataset and training scripts:

        1. scripts/preprocess_dataset.py   -> scaler.joblib, label_encoder.joblib, preprocessing_metadata.json
        2. scripts/train_model.py          -> best_model.joblib, model_evaluation_report.json
        3. scripts/train_anomaly_model.py  -> anomaly_model.joblib, anomaly_evaluation_report.json

Usage:
    python scripts/setup_models.py           # Generate only missing artifacts (in safe order)
    python scripts/setup_models.py --force   # Regenerate all artifacts from scratch
    python scripts/setup_models.py --check   # Verify artifacts exist without modifying anything
"""

import argparse
import subprocess
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = BASE_DIR / "scripts"
DATA_PATH = BASE_DIR / "data" / "network_dataset.csv"
MODELS_DIR = BASE_DIR / "models"

PREPROCESS_SCRIPT = SCRIPTS_DIR / "preprocess_dataset.py"
TRAIN_CLASSIFIER_SCRIPT = SCRIPTS_DIR / "train_model.py"
TRAIN_ANOMALY_SCRIPT = SCRIPTS_DIR / "train_anomaly_model.py"

PREPROCESS_ARTIFACTS = [
    MODELS_DIR / "scaler.joblib",
    MODELS_DIR / "label_encoder.joblib",
    MODELS_DIR / "preprocessing_metadata.json",
]
CLASSIFIER_ARTIFACTS = [
    MODELS_DIR / "best_model.joblib",
]
ANOMALY_ARTIFACTS = [
    MODELS_DIR / "anomaly_model.joblib",
]
ALL_REQUIRED_ARTIFACTS = [
    MODELS_DIR / "scaler.joblib",
    MODELS_DIR / "label_encoder.joblib",
    MODELS_DIR / "best_model.joblib",
    MODELS_DIR / "anomaly_model.joblib",
]


def _missing_files(paths: list[Path]) -> list[Path]:
    return [p for p in paths if not p.exists() or p.stat().st_size == 0]


def _run_step(label: str, script_path: Path) -> None:
    print(f"\n==> {label} ({script_path.relative_to(BASE_DIR)})")
    result = subprocess.run(
        [sys.executable, str(script_path)],
        cwd=str(BASE_DIR),
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(f"Step failed with exit code {result.returncode}: {script_path.name}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Generate or verify all required 6GNetAI ML model artifacts."
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Regenerate all preprocessing, classification, and anomaly artifacts.",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Check whether all required artifacts exist without running training.",
    )
    args = parser.parse_args()

    if args.check:
        missing = _missing_files(ALL_REQUIRED_ARTIFACTS)
        if missing:
            names = ", ".join(p.name for p in missing)
            print(f"MISSING_ARTIFACTS: {names}")
            print("Run: python scripts/setup_models.py (from the ml-service directory)")
            return 1
        print("ARTIFACTS_READY: All 4 required .joblib artifacts are present.")
        return 0

    if not DATA_PATH.exists():
        print(f"ERROR: Dataset not found at {DATA_PATH}")
        print("Run: python scripts/generate_dataset.py (from the ml-service directory) first.")
        return 1

    need_preprocess = args.force or bool(_missing_files(PREPROCESS_ARTIFACTS))
    # If preprocessing runs, rebuild both downstream models so all artifacts stay aligned
    need_classifier = args.force or need_preprocess or bool(_missing_files(CLASSIFIER_ARTIFACTS))
    need_anomaly = args.force or need_preprocess or bool(_missing_files(ANOMALY_ARTIFACTS))

    if not (need_preprocess or need_classifier or need_anomaly):
        print("All required ML artifacts already exist. Use --force to regenerate.")
        return 0

    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    try:
        if need_preprocess:
            _run_step("Step 1/3: Preprocessing dataset", PREPROCESS_SCRIPT)
        else:
            print("\n==> Step 1/3: Skipping preprocessing (artifacts already present)")

        if need_classifier:
            _run_step("Step 2/3: Training classification model", TRAIN_CLASSIFIER_SCRIPT)
        else:
            print("\n==> Step 2/3: Skipping classification training (best_model.joblib already present)")

        if need_anomaly:
            _run_step("Step 3/3: Training anomaly detection model", TRAIN_ANOMALY_SCRIPT)
        else:
            print("\n==> Step 3/3: Skipping anomaly training (anomaly_model.joblib already present)")
    except RuntimeError as exc:
        print(f"\nSETUP_FAILED: {exc}")
        return 1

    missing = _missing_files(ALL_REQUIRED_ARTIFACTS)
    if missing:
        names = ", ".join(p.name for p in missing)
        print(f"\nSETUP_INCOMPLETE: Missing required artifact(s): {names}")
        return 1

    print("\nSETUP_COMPLETE: All required ML artifacts are ready:")
    for path in ALL_REQUIRED_ARTIFACTS:
        print(f"  - {path.relative_to(BASE_DIR)} ({path.stat().st_size:,} bytes)")
    print("\nStart the ML service with:")
    print("  uvicorn app.main:app --reload --port 8000")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
