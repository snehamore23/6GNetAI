# 6GNetAI
### Intelligent Network Monitoring & AI-Based Prediction Platform

6GNetAI is a full-stack network monitoring platform featuring a React dashboard, a Node.js/Express API layer, and a Python FastAPI ML service for network condition classification and anomaly detection.

> **Development Data Notice:** Network telemetry, connected devices, alerts, and the ML training dataset (`ml-service/data/network_dataset.csv`) are **synthetic/simulated** for development and demonstration — they do not represent measurements from a live 6G network. Historical analytics and anomaly history currently use **temporary in-memory storage** and reset when the backend restarts. The Network Insights panel uses **rule-based analysis** (not a generative LLM).

## Architecture

```text
React + Vite + Tailwind Dashboard (localhost:5173)
        │
        ▼
Node.js + Express Backend API (localhost:5000)
        │
        ▼
Python FastAPI ML Service (127.0.0.1:8000)
   ├── Logistic Regression (4-class status prediction)
   └── Isolation Forest (anomaly detection)
```

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js, CORS, dotenv
- **AI/ML Service:** Python 3.12, FastAPI, Uvicorn, NumPy, Pandas, Scikit-learn, Joblib

## Key Features
- Live simulated network monitoring dashboard (speed, latency, packet loss, bandwidth, devices)
- 4-class network condition prediction (`Optimal`, `Normal`, `Warning`, `Critical`) with model probabilities
- Isolation Forest anomaly detection with anomaly history, filtering, and analytics
- Historical network performance trends, averages, and status distribution
- Weighted network health scoring (`0–100`) with actionable recommendations
- Rule-based Network Insights Assistant
- Express security hardening (security headers, body limits, strict input validation, rate limiting)

## Fresh Clone Setup & Run Guide

### 1. Python ML Service (Generate Model Artifacts & Start)

Generated `.joblib` model files (`scaler.joblib`, `label_encoder.joblib`, `best_model.joblib`, `anomaly_model.joblib`) are intentionally **excluded from Git**. Run `scripts/setup_models.py` once after cloning to generate them from the included synthetic dataset:

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python scripts/setup_models.py
uvicorn app.main:app --reload --port 8000
```

`setup_models.py` executes the scripts in exact dependency order:
1. `scripts/preprocess_dataset.py` → `scaler.joblib`, `label_encoder.joblib`, `preprocessing_metadata.json`
2. `scripts/train_model.py` → `best_model.joblib`, `model_evaluation_report.json`
3. `scripts/train_anomaly_model.py` → `anomaly_model.joblib`, `anomaly_evaluation_report.json`

Use `python scripts/setup_models.py --check` to verify artifacts or `--force` to regenerate them from scratch.

*(On macOS/Linux, activate the environment with `source .venv/bin/activate`.)*

### 2. Node.js Express Backend

In a second terminal:

```powershell
cd backend
npm install
Copy-Item .env.example .env   # On macOS/Linux: cp .env.example .env
npm run dev
```

Runs on `http://localhost:5000` (health check: `GET /api/health`).

### 3. React Frontend Dashboard

In a third terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env   # On macOS/Linux: cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.
