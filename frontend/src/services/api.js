const DEFAULT_API_URL = 'http://localhost:5000/api'
const DEFAULT_TIMEOUT_MS = 5000

// Read the backend base URL from Vite's environment variable and strip trailing slashes
export const API_BASE_URL = (import.meta.env?.VITE_API_URL || DEFAULT_API_URL).replace(
  /\/+$/,
  '',
)

/**
 * Reusable wrapper around fetch for calling the 6GNetAI Express API.
 * Adds JSON defaults, a request timeout, and clear error messages.
 */
export async function apiRequest(endpoint, options = {}) {
  const { timeout = DEFAULT_TIMEOUT_MS, signal, headers, ...fetchOptions } = options
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  const url = `${API_BASE_URL}${path}`

  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeout)

  // Forward an external abort signal (e.g. React effect cleanup) into our controller
  const handleExternalAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId)
      const abortError = new DOMException('Request aborted', 'AbortError')
      throw abortError
    }
    signal.addEventListener('abort', handleExternalAbort, { once: true })
  }

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...headers,
      },
    })

    // Parse JSON when the server responds with JSON
    const contentType = response.headers.get('content-type') || ''
    const data = contentType.includes('application/json') ? await response.json() : null

    if (!response.ok) {
      const message =
        data?.message || `Request failed with status ${response.status} (${response.statusText})`
      const error = new Error(message)
      error.status = response.status
      throw error
    }

    return data
  } catch (error) {
    if (timedOut) {
      throw new Error(`Request timed out after ${timeout / 1000}s while contacting ${url}`)
    }
    if (error.name === 'AbortError') {
      throw error
    }
    if (error instanceof TypeError) {
      throw new Error(
        `Unable to reach the backend API at ${url}. Ensure the Express server is running.`,
      )
    }
    throw error
  } finally {
    clearTimeout(timeoutId)
    if (signal) {
      signal.removeEventListener('abort', handleExternalAbort)
    }
  }
}

/**
 * Checks the health of the existing Express backend (GET /api/health).
 */
export function getBackendHealth(options = {}) {
  return apiRequest('/health', options)
}

/**
 * Fetches a full simulated network metrics snapshot (GET /api/network/metrics).
 */
export function getNetworkMetrics(options = {}) {
  return apiRequest('/network/metrics', options)
}

/**
 * Fetches simulated bandwidth metrics (GET /api/network/bandwidth).
 */
export function getBandwidthMetrics(options = {}) {
  return apiRequest('/network/bandwidth', options)
}

/**
 * Fetches simulated latency and packet loss metrics (GET /api/network/latency).
 */
export function getLatencyMetrics(options = {}) {
  return apiRequest('/network/latency', options)
}

/**
 * Fetches simulated connected network devices and summary counts (GET /api/network/devices).
 */
export function getConnectedDevices(options = {}) {
  return apiRequest('/network/devices', options)
}

/**
 * Sends five network metrics to Express -> FastAPI ML service (POST /api/ml/predict)
 * and returns the model's predicted network status, confidence, and class probabilities.
 */
export function getMLPrediction(metrics, options = {}) {
  const { headers, ...restOptions } = options
  const payload = {
    download_speed: metrics.download_speed,
    upload_speed: metrics.upload_speed,
    latency: metrics.latency,
    packet_loss: metrics.packet_loss,
    bandwidth_usage: metrics.bandwidth_usage,
  }

  return apiRequest('/ml/predict', {
    ...restOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(payload),
  })
}

/**
 * Sends five network metrics to Express -> FastAPI Isolation Forest model
 * (POST /api/ml/anomaly-detection) and returns anomaly status, score, and classification.
 */
export function getAnomalyDetection(metrics, options = {}) {
  const { headers, ...restOptions } = options
  const payload = {
    download_speed: metrics.download_speed,
    upload_speed: metrics.upload_speed,
    latency: metrics.latency,
    packet_loss: metrics.packet_loss,
    bandwidth_usage: metrics.bandwidth_usage,
  }

  return apiRequest('/ml/anomaly-detection', {
    ...restOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(payload),
  })
}

function buildQueryString(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

/**
 * Fetches paginated, filterable anomaly detection history (GET /api/ml/anomaly-history).
 */
export function getAnomalyHistory(params = {}, options = {}) {
  return apiRequest(`/ml/anomaly-history${buildQueryString(params)}`, options)
}

/**
 * Fetches summary statistics for stored anomaly detections (GET /api/ml/anomaly-stats).
 */
export function getAnomalyStats(params = {}, options = {}) {
  return apiRequest(`/ml/anomaly-stats${buildQueryString(params)}`, options)
}

/**
 * Fetches paginated historical network metrics (GET /api/network/history).
 */
export function getNetworkHistory(params = {}, options = {}) {
  return apiRequest(`/network/history${buildQueryString(params)}`, options)
}

/**
 * Fetches average performance metrics and status distribution (GET /api/network/analytics).
 */
export function getNetworkAnalytics(params = {}, options = {}) {
  return apiRequest(`/network/analytics${buildQueryString(params)}`, options)
}

/**
 * Fetches weighted network health score, category, per-metric scores,
 * actionable recommendations, and confirmed anomaly status (GET /api/network/health).
 */
export function getNetworkHealth(options = {}) {
  return apiRequest('/network/health', options)
}

/**
 * Fetches rule-based network insights synthesizing metrics, health score,
 * confirmed anomaly status, and historical analytics (GET /api/network/insights).
 */
export function getNetworkInsights(options = {}) {
  return apiRequest('/network/insights', options)
}

/**
 * Fetches available simulated scenarios and the currently active scenario
 * state from the backend (GET /api/network/scenario).
 */
export function getScenarioStatus(options = {}) {
  return apiRequest('/network/scenario', options)
}

/**
 * Starts a simulated network scenario on the backend (POST /api/network/scenario/start).
 */
export function startScenario(scenarioId, options = {}) {
  const { headers, ...restOptions } = options
  return apiRequest('/network/scenario/start', {
    ...restOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ scenario: scenarioId }),
  })
}

/**
 * Resets the simulated network scenario back to default mode
 * (POST /api/network/scenario/reset).
 */
export function resetScenario(options = {}) {
  const { headers, ...restOptions } = options
  return apiRequest('/network/scenario/reset', {
    ...restOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  })
}
