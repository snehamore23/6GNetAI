# 6GNetAI ML Service

Python FastAPI service foundation for future AI/ML features in **6GNetAI**.

> This initial setup provides only the service structure and health check API. No ML models, predictions, or anomaly detection logic are implemented yet.

## Folder Structure

```text
ml-service/
├── app/
│   ├── __init__.py
│   ├── main.py          # FastAPI entry point
│   └── routes/
│       ├── __init__.py
│       └── health.py    # GET /api/health endpoint
├── .env.example
├── .gitignore
├── README.md
└── requirements.txt
```

## Setup (Windows PowerShell)

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Run Locally

```powershell
uvicorn app.main:app --reload --port 8000
```

- Health check: `http://127.0.0.1:8000/api/health`
- Interactive docs (Swagger UI): `http://127.0.0.1:8000/docs`
