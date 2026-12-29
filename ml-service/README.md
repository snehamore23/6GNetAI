# 6GNetAI ML Service

Python FastAPI service powering 6GNetAI's **4-class network condition classification** (`Logistic Regression`) and **anomaly detection** (`Isolation Forest`).

## Folder Structure

```text
ml-service/
├── app/
│   ├── main.py                      # FastAPI entry point & startup loader
│   ├── routes/
│   │   ├── health.py                # GET /api/health
│   │   ├── prediction.py            # POST /api/predict
│   │   └── anomaly.py               # POST /api/anomaly-detection
│   ├── schemas/
│   │   ├── prediction.py
│   │   └── anomaly.py
│   └── services/
│       ├── model_service.py         # Logistic Regression inference
│       └── anomaly_service.py       # Isolation Forest inference
├── data/
│   └── network_dataset.csv          # Synthetic dataset (1,200 rows)
├── models/                          # Saved .joblib artifacts (gitignored) & JSON reports
├── scripts/
│   ├── generate_dataset.py          # Optional: regenerate synthetic dataset
│   ├── preprocess_dataset.py        # Step 1: scaler, label encoder & metadata
│   ├── train_model.py               # Step 2: train & select classifier
│   ├── train_anomaly_model.py       # Step 3: train Isolation Forest detector
│   └── setup_models.py              # One-command runner for Steps 1–3
├── .env.example
├── .gitignore
├── README.md
└── requirements.txt
```

## Fresh Clone Setup (Windows PowerShell)

Generated `.joblib` model files are excluded from Git. Create the virtual environment, install dependencies, and generate all required model artifacts before starting FastAPI:

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python scripts/setup_models.py
```

`setup_models.py` runs the existing scripts in exact dependency order:
1. `scripts/preprocess_dataset.py` → `scaler.joblib`, `label_encoder.joblib`, `preprocessing_metadata.json`
2. `scripts/train_model.py` → `best_model.joblib`, `model_evaluation_report.json`
3. `scripts/train_anomaly_model.py` → `anomaly_model.joblib`, `anomaly_evaluation_report.json`

Useful flags:
- `python scripts/setup_models.py --check` — verify all 4 `.joblib` artifacts exist without retraining.
- `python scripts/setup_models.py --force` — rebuild all artifacts from scratch.

### Manual Alternative (Exact Order)

```powershell
python scripts/preprocess_dataset.py
python scripts/train_model.py
python scripts/train_anomaly_model.py
```

## Run Locally

```powershell
uvicorn app.main:app --reload --port 8000
```

- Health check: `http://127.0.0.1:8000/api/health`
- Classification API: `POST http://127.0.0.1:8000/api/predict`
- Anomaly detection API: `POST http://127.0.0.1:8000/api/anomaly-detection`
- Interactive docs (Swagger UI): `http://127.0.0.1:8000/docs`
