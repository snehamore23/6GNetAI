# 6GNetAI Backend API

Node.js + Express 5 REST API that generates simulated network telemetry, scores network health, produces rule-based insights, caches Isolation Forest responses, and proxies ML requests to the Python FastAPI service.

For project overview, architecture, and full endpoint tables, see the root [README.md](../README.md).

## Folder Structure

```text
backend/
├── config/env.js                         # Environment parsing & safe defaults
├── controllers/                          # HTTP request handlers
├── data/                                 # Sample simulated devices & metrics
├── middleware/
│   ├── errorHandler.js                   # 404 & centralized error responses
│   ├── rateLimiter.js                    # In-memory per-process rate limiting
│   ├── requestLogger.js                  # HTTP request logging
│   ├── securityHeaders.js                # Standard HTTP security headers
│   └── validatePredictionInput.js        # Strict 5-metric allow-list validation
├── models/                               # Data shape builders & fingerprints
├── repositories/                         # In-memory history stores (async contract)
├── routes/                               # Express route definitions
├── services/                             # Generator, health scoring, insights, ML client
├── tests/                                # node:test API & service test suites
├── utils/                                # HTTP & query-param helpers
├── .env.example
├── package.json
└── server.js                             # Express entry point
```

## Setup & Run

```powershell
cd backend
npm install
Copy-Item .env.example .env    # macOS/Linux: cp .env.example .env
npm run dev                    # Watch mode (node --watch server.js)
```

For production (non-watch) execution:

```powershell
npm start                      # node server.js
```

Default base URL: `http://localhost:5000` (health check: `GET /api/health`).

## Key Configuration (`.env.example`)

Copy `backend/.env.example` to `backend/.env` and adjust as needed:

- **Core:** `PORT` (`5000`), `NODE_ENV` (`development`), `CLIENT_URL` (`http://localhost:5173`)
- **ML Integration:** `ML_SERVICE_URL` (`http://127.0.0.1:8000`), `ML_SERVICE_TIMEOUT_MS` (`5000`)
- **Hardening & Proxy:** `JSON_BODY_LIMIT` (`16kb`), `TRUST_PROXY` (`false` locally; set `1` behind a single reverse proxy like Render — blanket `true` is rejected), `CROSS_ORIGIN_RESOURCE_POLICY` (`same-site` locally; `cross-origin` for cross-domain deploy)
- **Rate Limits (in-memory):** `API_RATE_LIMIT_WINDOW_MS` (`60000`), `API_RATE_LIMIT_MAX` (`120`), `ML_RATE_LIMIT_WINDOW_MS` (`60000`), `ML_RATE_LIMIT_MAX` (`30`)
- **Storage & Caching (in-memory):** `NETWORK_HISTORY_MAX_RECORDS` (`1000`), `ANOMALY_CACHE_TTL_MS` (`30000`)

## In-Memory Storage & Caching Notes

- Both `networkMetricsHistoryRepository` and `anomalyHistoryRepository` keep up to `1000` records in memory and expose `async` methods so MongoDB/Mongoose can replace them later. All stored records reset on server restart.
- `anomalyDetectionClient.js` caches verified FastAPI Isolation Forest responses by exact 5-metric fingerprint (bounded at `500` entries, expires after `ANOMALY_CACHE_TTL_MS`), deduplicates concurrent in-flight requests, and records only verified fresh responses in anomaly history.

## Security & Validation

- `X-Powered-By` is disabled and standard security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`) are attached to every response.
- `POST /api/ml/predict` and `POST /api/ml/anomaly-detection` reject non-object bodies, prototype-pollution keys (`__proto__`, `constructor`, `prototype`), non-finite numbers, and out-of-range values with HTTP `422`.
- History and analytics endpoints validate `page` (`>= 1`), `limit` (`1–100`, default `10`), ISO dates (`YYYY-MM-DD` `endDate` treated as inclusive UTC end-of-day), and `startDate <= endDate` with HTTP `400`.

## Quick API Usage Examples

```powershell
# Health check
curl http://localhost:5000/api/health

# Simulated network reading
curl http://localhost:5000/api/network/metrics

# Paginated history & analytics
curl "http://localhost:5000/api/network/history?page=1&limit=10&status=Normal"
curl "http://localhost:5000/api/network/analytics"

# Health score & rule-based insights
curl http://localhost:5000/api/network/health
curl http://localhost:5000/api/network/insights

# ML status prediction (PowerShell: use Invoke-RestMethod or curl.exe)
curl.exe -X POST http://localhost:5000/api/ml/predict `
  -H "Content-Type: application/json" `
  -d "{\"download_speed\":750,\"upload_speed\":350,\"latency\":15,\"packet_loss\":0.5,\"bandwidth_usage\":70}"

# ML anomaly detection
curl.exe -X POST http://localhost:5000/api/ml/anomaly-detection `
  -H "Content-Type: application/json" `
  -d "{\"download_speed\":750,\"upload_speed\":350,\"latency\":15,\"packet_loss\":0.5,\"bandwidth_usage\":70}"
```

*(On macOS/Linux, use standard `curl` with single-quoted JSON and `\` line continuations.)*

## Testing

```powershell
cd backend
npm test
```

Runs `node --test tests/*.test.js` covering both API endpoints (`tests/api.test.js`) and backend services (`tests/services.test.js`).
