import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load variables from backend/.env regardless of the working directory
dotenv.config({ path: path.resolve(__dirname, '../.env') })

function parsePositiveInt(rawValue, fallback) {
  const parsed = Number.parseInt(rawValue, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const SAFE_TRUST_PROXY_KEYWORDS = new Set(['loopback', 'linklocal', 'uniquelocal'])
const ALLOWED_CORP_VALUES = new Set(['same-origin', 'same-site', 'cross-origin'])

/**
 * Parses Express 'trust proxy' safely.
 * Defaults to false for local development and rejects blanket 'true' so
 * arbitrary X-Forwarded-For headers are never blindly trusted.
 */
function parseTrustProxy(rawValue) {
  if (rawValue === undefined || rawValue === '') return false
  const normalized = String(rawValue).trim().toLowerCase()
  if (normalized === 'false' || normalized === '0') return false
  if (SAFE_TRUST_PROXY_KEYWORDS.has(normalized)) return normalized
  if (/^\d+$/.test(normalized)) {
    const hops = Number.parseInt(normalized, 10)
    return hops > 0 ? hops : false
  }
  console.warn(
    `[CONFIG] Ignoring unsafe/invalid TRUST_PROXY value "${rawValue}". Falling back to false.`
  )
  return false
}

function parseCorpHeader(rawValue) {
  if (rawValue === undefined || rawValue === '') return 'same-site'
  const normalized = String(rawValue).trim().toLowerCase()
  if (ALLOWED_CORP_VALUES.has(normalized)) return normalized
  console.warn(
    `[CONFIG] Invalid CROSS_ORIGIN_RESOURCE_POLICY "${rawValue}". Falling back to "same-site".`
  )
  return 'same-site'
}

const config = {
  port: parsePositiveInt(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mlServiceUrl: (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(
    /\/+$/,
    ''
  ),
  mlServiceTimeoutMs: parsePositiveInt(process.env.ML_SERVICE_TIMEOUT_MS, 5000),
  jsonBodyLimit: process.env.JSON_BODY_LIMIT || '16kb',
  apiRateLimitWindowMs: parsePositiveInt(process.env.API_RATE_LIMIT_WINDOW_MS, 60_000),
  apiRateLimitMax: parsePositiveInt(process.env.API_RATE_LIMIT_MAX, 120),
  mlRateLimitWindowMs: parsePositiveInt(process.env.ML_RATE_LIMIT_WINDOW_MS, 60_000),
  mlRateLimitMax: parsePositiveInt(process.env.ML_RATE_LIMIT_MAX, 30),
  networkHistoryMaxRecords: parsePositiveInt(
    process.env.NETWORK_HISTORY_MAX_RECORDS,
    1000
  ),
  anomalyCacheTtlMs: parsePositiveInt(process.env.ANOMALY_CACHE_TTL_MS, 30_000),
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  crossOriginResourcePolicy: parseCorpHeader(process.env.CROSS_ORIGIN_RESOURCE_POLICY),
}

export default config
