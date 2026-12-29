# 6GNetAI — Intelligent Network Monitoring & AI-Based Prediction Platform

6GNetAI is a full-stack network monitoring, anomaly detection, and health-scoring platform combining a **React + Vite + Tailwind CSS** dashboard, a **Node.js + Express** REST API, and a **Python FastAPI** machine learning service powered by **Scikit-learn**.

> **Important Technical Notice**
> - **Simulated Telemetry:** All network metrics, connected devices, client-side alerts, and the ML training dataset (`ml-service/data/network_dataset.csv`, 1,200 rows) are **synthetic/simulated** for development and demonstration. This project does **not** connect to a real 6G network or capture live hardware packets.
> - **Rule-Based Insights:** The **AI Insights** panel uses **deterministic rule-based analysis** over live backend metrics, health scores, confirmed anomaly flags, and history — it is **not** a generative AI or LLM.
> - **In-Memory Storage & Caching:** Historical network metrics, anomaly detection history, the anomaly response cache, and rate-limiter counters are stored **in memory** inside the Express process and reset whenever the backend restarts. MongoDB integration is planned for a future release.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Project Objectives](#project-objectives)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [How the Application Works](#how-the-application-works)
- [AI/ML Implementation Details](#aiml-implementation-details)
- [Anomaly Detection](#anomaly-detection)
- [Network Health Scoring](#network-health-scoring)
- [Network Insights Assistant](#network-insights-assistant)
- [Screenshots](#screenshots)
- [Installation & Setup](#installation--setup)
- [Environment Variables](#environment-variables)
- [API Endpoints](#api-endpoints)
- [Testing](#testing)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [Future Improvements](#future-improvements)
- [Author & Project Information](#author--project-information)

---

## Problem Statement

Modern high-density networks generate continuous performance signals (throughput, latency, packet loss, and bandwidth utilization). Manually watching raw counters makes it difficult to spot early degradation, distinguish normal variance from unusual behavior, or prioritize remediation across multiple indicators.

6GNetAI demonstrates an end-to-end architecture that visualizes simulated telemetry, classifies network conditions with a trained ML model, detects anomalous metric patterns with an unsupervised detector, scores overall network health, and surfaces clear operational recommendations.

---

## Project Objectives

- Monitor simulated network performance metrics and connected devices in a responsive dark-themed dashboard.
- Predict 4-class network condition status (`Optimal`, `Normal`, `Warning`, `Critical`) using a trained Scikit-learn classifier served via FastAPI.
- Detect unusual network behavior using **Isolation Forest** with bounded caching and history tracking.
- Compute an interpretable, weighted **0–100 Network Health Score** with non-contradictory recommendations.
- Provide deterministic **rule-based insights** summarizing performance trends and anomaly status.
- Maintain clean separation between frontend, backend API, and ML microservice with request validation, rate limiting, security headers, and automated tests.

---

## Key Features

- **Responsive Dark-Themed Dashboard:** Built with React, Vite, Tailwind CSS, Recharts, and Lucide Icons; verified across desktop (`1920×1080`), laptop (`1366×768`), tablet (`768×1024`), mobile (`390×844`), and small mobile (`320×568`) viewports with a collapsible navigation drawer.
- **8 Dashboard Views:** `Overview`, `Performance`, `Network Analytics`, `Devices`, `AI Predictions`, `AI Insights`, `Anomalies & Alerts`, and `Network Health`.
- **Live Simulated Polling:** Polls `GET /api/network/metrics` every 5 seconds (pauses in hidden browser tabs and supports manual pause/resume and one-click sample refresh).
- **Connected Devices Registry:** Searchable, status-filterable table of simulated devices with link speeds, device type, connection type, and private IP addresses.
- **ML Congestion / Status Prediction:** Sends the five core metrics to `POST /api/ml/predict` and displays the predicted class, model confidence, and per-class probability bars alongside a simulated load forecast preview chart.
- **Anomaly Detection & History:** Evaluates metrics with **Isolation Forest** via `POST /api/ml/anomaly-detection`, caches results with TTL + in-flight deduplication, and displays paginated, filterable history with summary statistics.
- **Historical Performance Analytics:** Tracks average throughput, latency, packet loss, bandwidth utilization, status distribution chart, and paginated history table with date/status filters.
- **Weighted Network Health Scoring:** Computes a `0–100` score, category (`Excellent`, `Good`, `Fair`, `Poor`), per-metric scores, and actionable recommendations.
- **Rule-Based Insights Assistant:** Synthesizes metrics, health score, confirmed anomaly status, and analytics into structured observations and recommended actions.
- **API Hardening:** Security headers (`nosniff`, `DENY`, `CSP`, `CORP`, `Referrer-Policy`, `Permissions-Policy`), disabled `X-Powered-By`, explicit `TRUST_PROXY` parsing, strict `16kb` JSON body limit, allow-listed numeric input validation with prototype-pollution key rejection, and per-route in-memory rate limiting.

---

## System Architecture

```text
┌────────────────────────────────────────────────────────┐
│  React + Vite + Tailwind Dashboard (frontend/)         │
│  Port: 5173 (dev)  •  Recharts  •  Responsive UI       │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP/JSON (CORS)
                            ▼
┌────────────────────────────────────────────────────────┐
│  Node.js + Express REST API (backend/)                 │
│  Port: 5000  •  Validation  •  Rate Limiting           │
│  ├── Simulated Metrics & Devices Generator             │
│  ├── Weighted Health Scoring & Rule-Based Insights     │
│  ├── In-Memory Metric History & Anomaly History        │
│  └── Anomaly Detection TTL Cache & In-Flight Dedupe    │
└───────────────────────────┬────────────────────────────┘
                            │ Internal HTTP/JSON
                            ▼
┌────────────────────────────────────────────────────────┐
│  Python FastAPI ML Service (ml-service/)               │
│  Port: 8000  •  Scikit-learn  •  Joblib Artifacts      │
│  ├── Logistic Regression (4-class status classifier)   │
│  └── Isolation Forest (unsupervised anomaly detector)  │
└────────────────────────────────────────────────────────┘
```

The frontend communicates **only** with the Express backend. The backend keeps `ML_SERVICE_URL` private, validates all payloads, and forwards inference requests to FastAPI.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, Recharts 3, Lucide React |
| **Backend** | Node.js (ESM), Express 5, CORS, dotenv |
| **AI / ML Service** | Python 3.12, FastAPI, Uvicorn, Pydantic, NumPy, Pandas, Scikit-learn, Joblib |
| **Testing** | Node.js native test runner (`node --test`), Pytest + HTTPX (FastAPI `TestClient`) |
| **Storage (Current)** | Temporary in-memory repositories in Express (async contract designed for future MongoDB replacement) |
| **Version Control** | Git & GitHub |

---

## How the Application Works

1. **Metrics Generation:** When the dashboard requests `GET /api/network/metrics`, the Express backend generates a simulated reading (`downloadSpeed`, `uploadSpeed`, `latency`, `packetLoss`, `bandwidthUsage`, `networkStatus`, `timestamp`) and saves it to the bounded in-memory metrics history store.
2. **ML Status Prediction:** The frontend sends those five metrics (in `snake_case`) to `POST /api/ml/predict`. Express validates the input and calls FastAPI's `/api/predict`, which scales features with `StandardScaler` and returns the **Logistic Regression** predicted class, confidence percentage, and probabilities for all four classes.
3. **Anomaly Detection & Caching:** The frontend (plus the Health and Insights endpoints) calls the shared `AnomalyDetectionClient`. Requests are keyed by a 5-metric fingerprint, deduplicated while in flight, and cached for `ANOMALY_CACHE_TTL_MS` (default `30s`) before calling FastAPI's `/api/anomaly-detection` (**Isolation Forest**). Verified fresh results are recorded in the in-memory anomaly history store.
4. **Health Scoring:** `GET /api/network/health` evaluates the latest metrics with piecewise-linear scoring and fixed weights, checks confirmed anomaly status (never inferred from raw score), and returns prioritized recommendations.
5. **Rule-Based Insights:** `GET /api/network/insights` combines metrics, health score, confirmed anomaly status, analytics averages, and historical anomaly counts into deterministic summary explanations and recommended actions.
6. **Dashboard Visualization:** The React frontend polls every 5 seconds while the tab is visible, lazy-loads secondary panels for fast initial paint, and handles backend/ML errors gracefully without crashing the UI.

---

## AI/ML Implementation Details

Both models are trained from the included synthetic dataset (`ml-service/data/network_dataset.csv`, **1,200 rows**) using a stratified 80/20 split (`960` train / `240` test, `random_state=42`). Generated `.joblib` artifacts are excluded from Git and created locally by `python scripts/setup_models.py`.

**Input Features (5 numeric features, scaled via `StandardScaler` fit on training set only):**

| Feature | Unit | Validation Rule |
| --- | --- | --- |
| `download_speed` | Mbps | Finite number `>= 0` |
| `upload_speed` | Mbps | Finite number `>= 0` |
| `latency` | ms | Finite number `> 0` |
| `packet_loss` | % | Finite number `0–100` |
| `bandwidth_usage` | % | Finite number `0–100` |

**Network Condition Classifier Comparison** *(from `ml-service/models/model_evaluation_report.json`; selection criterion: `f1_macro`, tie-breakers: `accuracy`, `recall_macro`)*:

| Model | Accuracy | Macro F1 | Macro Precision | Macro Recall | Selected |
| --- | ---: | ---: | ---: | ---: | :---: |
| **Logistic Regression** | **0.9792** | **0.9809** | **0.9806** | **0.9813** | Yes (`best_model.joblib`) |
| Random Forest | 0.9750 | 0.9771 | 0.9780 | 0.9764 | No |
| Decision Tree | 0.9250 | 0.9287 | 0.9293 | 0.9285 | No |

Classes predicted: `Optimal`, `Normal`, `Warning`, `Critical`.

---

## Anomaly Detection

The anomaly detector uses Scikit-learn's **`IsolationForest`** (`n_estimators=200`, `contamination=0.05`, `random_state=42`), trained exclusively on the **528 healthy baseline training samples** (`Normal` and `Optimal`).

- **Score Convention:** Negated `decision_function` — higher values are more anomalous; **`> 0`** is classified as **`Anomaly`**, while **`<= 0`** is classified as **`Normal`**.
- **Evaluation vs. `Warning` & `Critical` Classes** *(240 test samples, from `ml-service/models/anomaly_evaluation_report.json`)*:
  - Accuracy: **0.9750**
  - Precision: **0.9554**
  - Recall: **0.9907** *(Critical-class recall: **1.0000**; 48/48 flagged)*
  - F1 Score: **0.9727**
- **Single-Metric Sensitivity Note:** In the built-in sanity probe, an isolated latency spike (`120 ms` while speed, packet loss, and bandwidth remained healthy) scored **`-0.0282`** (`Normal`), whereas high packet loss (`12%`) and extreme combined degradation (`bandwidth_usage: 99%`) were flagged as `Anomaly`. See [Known Limitations](#known-limitations).

---

## Network Health Scoring

Computed deterministically in `backend/services/networkHealthService.js` using clamped piecewise-linear interpolation (`0–100`) per metric:

| Metric | Weight | Score = 100 Anchor | Score = 0 Anchor |
| --- | ---: | --- | --- |
| `downloadSpeed` | 20% | `>= 850 Mbps` | `0 Mbps` |
| `uploadSpeed` | 15% | `>= 400 Mbps` | `0 Mbps` |
| `latency` | 25% | `<= 10 ms` | `>= 70 ms` |
| `packetLoss` | 20% | `<= 0.1%` | `>= 6.0%` |
| `bandwidthUsage` | 20% | `<= 55%` | `100%` |

**Health Categories:** `90–100` **Excellent** · `75–89` **Good** · `50–74` **Fair** · `0–49` **Poor**.

Recommendations are generated from threshold rules, deduplicated, and sorted `critical` → `warning` → `info`. An AI anomaly recommendation is added **only** when Isolation Forest explicitly returns `anomalyDetected === true`.

---

## Network Insights Assistant

The **AI Insights** tab (`GET /api/network/insights`) is powered by a **deterministic rule-based engine** (`backend/services/networkInsightsService.js`), **not** a large language model (LLM). It synthesizes:
- Latest simulated network metrics and historical averages (with percentage deltas)
- Weighted Network Health Score and weakest-scoring metrics
- Confirmed Isolation Forest anomaly status and historical anomaly statistics
- Source availability flags (`metrics`, `anomalyDetection`, `networkAnalytics`, `anomalyHistory`)

---

## Screenshots

> Screenshots have not been added yet. Capture screenshots from the running app and place them in a folder such as `docs/screenshots/`, then link them here.

Suggested views to capture:
- `Overview` (desktop `1920×1080` or `1366×768`)
- `AI Predictions` & `Anomalies & Alerts`
- `Network Analytics` & `AI Insights`
- Mobile layout (`390×844`) with navigation drawer open

---

## Installation & Setup

### Prerequisites
- **Node.js** (with `npm`) — tested with `v24.18.0` / `npm 11.16.0`
- **Python 3.12+** (with `pip` and `venv`) — tested with `Python 3.12.10`
- **Git**

Run the three services in separate terminals.

### 1. Python ML Service (`ml-service/`)

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1       # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python scripts/setup_models.py
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

See [ml-service/README.md](ml-service/README.md) for artifact flags (`--check`, `--force`), manual pipeline steps, and dev dependencies.

### 2. Node.js Express Backend (`backend/`)

```powershell
cd backend
npm install
Copy-Item .env.example .env        # macOS/Linux: cp .env.example .env
npm run dev
```

Runs on `http://localhost:5000` (use `npm start` for non-watch mode). See [backend/README.md](backend/README.md) for API usage examples and middleware details.

### 3. React Frontend Dashboard (`frontend/`)

```powershell
cd frontend
npm install
Copy-Item .env.example .env        # macOS/Linux: cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

---

## Environment Variables

### Frontend (`frontend/.env.example`)

| Variable | Default / Example | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL of the Express backend API |

### Backend (`backend/.env.example`)

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Express server port |
| `NODE_ENV` | `development` | Runtime environment label |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS frontend origin |
| `ML_SERVICE_URL` | `http://127.0.0.1:8000` | Internal FastAPI ML service base URL |
| `ML_SERVICE_TIMEOUT_MS` | `5000` | Timeout (ms) for requests to FastAPI |
| `JSON_BODY_LIMIT` | `16kb` | Maximum JSON request body size |
| `TRUST_PROXY` | `false` | Express proxy trust (`false` locally, `1` on Render) |
| `CROSS_ORIGIN_RESOURCE_POLICY` | `same-site` | CORP header (`same-site` locally, `cross-origin` across domains) |
| `API_RATE_LIMIT_WINDOW_MS` | `60000` | General `/api` rate-limit window (ms) |
| `API_RATE_LIMIT_MAX` | `120` | Max requests per window for general `/api` routes |
| `ML_RATE_LIMIT_WINDOW_MS` | `60000` | Rate-limit window (ms) for ML endpoints |
| `ML_RATE_LIMIT_MAX` | `30` | Max requests per window for ML endpoints |
| `NETWORK_HISTORY_MAX_RECORDS` | `1000` | Max readings kept in in-memory network history |
| `ANOMALY_CACHE_TTL_MS` | `30000` | TTL (ms) for cached Isolation Forest responses |

### Python ML Service (`ml-service/.env.example`)

| Variable | Default | Description |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Host interface passed to `uvicorn` |
| `PORT` | `8000` | Port passed to `uvicorn` |
| `ENVIRONMENT` | `development` | Deployment environment label |
| `ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:5000` | Comma-separated CORS origins for FastAPI |

---

## API Endpoints

### Express Backend (`http://localhost:5000`)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Backend liveness check (status, service, environment, uptime, timestamp) |
| `GET` | `/api/network/metrics` | Generates a simulated reading and records it in in-memory history |
| `GET` | `/api/network/bandwidth` | Returns simulated download, upload, bandwidth usage, and status |
| `GET` | `/api/network/latency` | Returns simulated latency, packet loss, and status |
| `GET` | `/api/network/devices` | Returns simulated connected devices and online/offline summary counts |
| `GET` | `/api/network/history` | Paginated metric history (`page`, `limit`, `status`, `startDate`, `endDate`) |
| `GET` | `/api/network/analytics` | Average metrics and status distribution (`startDate`, `endDate`) |
| `GET` | `/api/network/health` | Weighted health score (`0–100`), category, metric scores, recommendations, confirmed anomaly flag |
| `GET` | `/api/network/insights` | Rule-based insights synthesizing metrics, health, anomalies, and analytics |
| `POST` | `/api/ml/predict` | Validates 5 metrics and proxies to FastAPI Logistic Regression classifier |
| `POST` | `/api/ml/anomaly-detection` | Validates 5 metrics and calls FastAPI Isolation Forest (with TTL cache & dedupe) |
| `GET` | `/api/ml/anomaly-history` | Paginated anomaly history (`page`, `limit`, `classification`, `startDate`, `endDate`) |
| `GET` | `/api/ml/anomaly-stats` | Anomaly history counts and percentages (`startDate`, `endDate`) |

### FastAPI ML Service (`http://127.0.0.1:8000`)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness check confirming the FastAPI process is running |
| `GET` | `/api/ready` | Readiness check verifying both classification and anomaly `.joblib` models loaded (`503` if missing) |
| `POST` | `/api/predict` | 4-class network condition prediction (`Optimal`, `Normal`, `Warning`, `Critical`) |
| `POST` | `/api/anomaly-detection` | Isolation Forest anomaly classification, score, and timestamp |
| `GET` | `/docs` | Interactive OpenAPI / Swagger documentation |

---

## Testing

```powershell
# Frontend unit tests (API service) & production build
cd frontend
npm test
npm run build

# Backend unit & API tests
cd backend
npm test

# Python ML service tests (requires dev dependencies)
cd ml-service
pip install -r requirements-dev.txt
pytest
```

All npm test scripts use Node's built-in `node --test tests/*.test.js` runner (zero extra test dependencies).

---

## Deployment

No live deployment URLs are configured yet. The codebase includes environment settings compatible with splitting services across **Vercel** (frontend) and **Render** (backend & ML service):

1. **Python ML Service (e.g., Render Web Service):**
   - Build: `pip install -r requirements.txt && python scripts/setup_models.py`
   - Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Health check path: `/api/ready`
   - Set `ALLOWED_ORIGINS` to your deployed backend URL.
2. **Node.js Backend (e.g., Render Web Service):**
   - Build: `npm install`
   - Start: `npm start`
   - Health check path: `/api/health`
   - Set `NODE_ENV=production`, `CLIENT_URL=<your-frontend-url>`, `ML_SERVICE_URL=<your-ml-service-url>`, `TRUST_PROXY=1`, and `CROSS_ORIGIN_RESOURCE_POLICY=cross-origin`.
3. **React Frontend (e.g., Vercel):**
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Set `VITE_API_URL=<your-backend-url>/api`.

---

## Known Limitations

- **Simulated Data Only:** Telemetry, connected devices, and the 1,200-row training CSV are synthetic — metrics do not reflect real-world 6G RF, core, or ISP traffic.
- **No Persistent Database Yet:** Network history, anomaly history (capped at 1,000 records each), anomaly cache, and rate-limiter buckets live in memory and reset on backend restart.
- **Client-Side Operational Alerts:** The alert list shown in `Alerts & Notifications` (`frontend/src/data/simulatedData.js`) is seeded client-side and acknowledged in browser state only.
- **Single-Metric Anomaly Sensitivity:** Because Isolation Forest evaluates all five features jointly on the synthetic baseline, an extreme spike in a single metric (e.g., latency `120 ms` alone) may still score as `Normal`.
- **Rule-Based Insights:** The insights assistant uses deterministic thresholds and templates rather than an LLM or natural-language query interface.
- **No User Authentication:** Endpoints are open (protected by CORS, validation, headers, and rate limiting) without login/RBAC.
- **Wide Tables on Small Mobile:** Data tables scroll horizontally (`overflow-x-auto`) on narrow screens to keep columns legible.

---

## Future Improvements

- Replace in-memory repositories with **MongoDB / Mongoose** for persistent metrics, anomaly history, device registry, and alerts.
- Add backend-generated, persistent operational alerts tied to confirmed anomalies and sustained threshold breaches.
- Retrain models on real anonymized network telemetry datasets and add multivariate drift monitoring.
- Add user authentication and role-based access control.
- Add end-to-end automated browser tests (e.g., Playwright) and CI workflows (GitHub Actions).
- Add real-time streaming via WebSockets / Server-Sent Events to reduce polling overhead.
- Expand the insights module with configurable alert thresholds and exportable reports (CSV/JSON).

---

## Author & Project Information

- **Project:** 6GNetAI — Intelligent Network Monitoring & AI-Based Prediction Platform
- **Author:** *Add your name*
- **GitHub:** *Add your repository URL*
- **Contact:** *Add your email or LinkedIn (optional)*
- **License:** *Specify license (e.g., MIT) — no LICENSE file is currently present in this repository.*
