import config from '../config/env.js'
import { buildMetricFingerprint } from '../models/anomalyHistoryModel.js'
import { anomalyHistoryRepository } from '../repositories/anomalyHistoryRepository.js'

const DEFAULT_MAX_CACHE_ENTRIES = 500

function isConnectionError(error) {
  if (error instanceof TypeError) {
    return true
  }
  const code = error?.cause?.code || error?.code
  return [
    'ECONNREFUSED',
    'ENOTFOUND',
    'ECONNRESET',
    'EHOSTUNREACH',
    'ETIMEDOUT',
  ].includes(code)
}

async function parseJsonSafely(response) {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    return null
  }
  try {
    return await response.json()
  } catch {
    return null
  }
}

function normalizeMetricsInput(metrics) {
  return {
    download_speed: metrics.download_speed ?? metrics.downloadSpeed,
    upload_speed: metrics.upload_speed ?? metrics.uploadSpeed,
    latency: metrics.latency,
    packet_loss: metrics.packet_loss ?? metrics.packetLoss,
    bandwidth_usage: metrics.bandwidth_usage ?? metrics.bandwidthUsage,
  }
}

function isValidAnomalyPayload(data) {
  const validClassification =
    data?.classification === 'Normal' || data?.classification === 'Anomaly'
  return Boolean(
    data &&
      data.success === true &&
      typeof data.anomaly_detected === 'boolean' &&
      typeof data.anomaly_score === 'number' &&
      Number.isFinite(data.anomaly_score) &&
      validClassification
  )
}

/**
 * Shared FastAPI Isolation Forest client with:
 * 1. Bounded TTL cache keyed by exact 5-metric fingerprint (prevents duplicate calls
 *    across /api/ml/anomaly-detection, /api/network/health, and /api/network/insights).
 * 2. In-flight request deduplication (concurrent callers share a single FastAPI call).
 * 3. Safe expiry (expired entries are evicted and re-fetched — never returned as current).
 * 4. History recording on verified fresh FastAPI results only (never stores failures or fakes).
 */
export class AnomalyDetectionClient {
  constructor({
    mlServiceUrl = config.mlServiceUrl,
    timeoutMs = config.mlServiceTimeoutMs,
    ttlMs = config.anomalyCacheTtlMs,
    maxEntries = DEFAULT_MAX_CACHE_ENTRIES,
    historyRepository = anomalyHistoryRepository,
    fetchImpl = fetch,
  } = {}) {
    this.mlServiceUrl = mlServiceUrl
    this.timeoutMs = timeoutMs
    this.ttlMs = ttlMs
    this.maxEntries = maxEntries
    this.historyRepository = historyRepository
    this.fetchImpl = fetchImpl

    this.cache = new Map()
    this.inFlight = new Map()
    this.stats = {
      fastApiCalls: 0,
      cacheHits: 0,
      inFlightDedupes: 0,
    }
  }

  _getFreshCached(fingerprint) {
    const entry = this.cache.get(fingerprint)
    if (!entry) return null

    if (Date.now() - entry.cachedAt >= this.ttlMs) {
      this.cache.delete(fingerprint)
      return null
    }

    return entry
  }

  _setCached(fingerprint, data, historyStored) {
    // Re-insert so insertion order reflects recency for bounded FIFO/LRU eviction
    this.cache.delete(fingerprint)
    this.cache.set(fingerprint, {
      data,
      historyStored,
      cachedAt: Date.now(),
    })

    if (this.cache.size > this.maxEntries) {
      const oldestKey = this.cache.keys().next().value
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey)
      }
    }
  }

  async _callFastApi(input, fingerprint) {
    this.stats.fastApiCalls += 1

    const controller = new AbortController()
    let timedOut = false
    const timeoutId = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, this.timeoutMs)

    try {
      const response = await this.fetchImpl(
        `${this.mlServiceUrl}/api/anomaly-detection`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(input),
          signal: controller.signal,
        }
      )

      const data = await parseJsonSafely(response)

      if (response.status === 422) {
        return {
          ok: false,
          status: 422,
          message: 'Invalid network metrics input.',
          details: data?.detail ?? null,
        }
      }

      if (response.status === 503) {
        return {
          ok: false,
          status: 503,
          message: 'Anomaly detection service is unavailable.',
        }
      }

      if (!response.ok) {
        return {
          ok: false,
          status: 502,
          message: 'Received an unexpected response from the anomaly detection service.',
        }
      }

      if (!isValidAnomalyPayload(data)) {
        return {
          ok: false,
          status: 502,
          message: 'Received an invalid response from the anomaly detection service.',
        }
      }

      const resolvedInput = data.input ?? input
      const resolvedTimestamp = data.timestamp || new Date().toISOString()

      // Persist ONLY verified real Isolation Forest results
      let historyStored = false
      try {
        const saveResult = await this.historyRepository.saveDetection({
          anomaly_detected: data.anomaly_detected,
          anomaly_score: data.anomaly_score,
          classification: data.classification,
          download_speed: resolvedInput.download_speed,
          upload_speed: resolvedInput.upload_speed,
          latency: resolvedInput.latency,
          packet_loss: resolvedInput.packet_loss,
          bandwidth_usage: resolvedInput.bandwidth_usage,
          timestamp: resolvedTimestamp,
        })
        historyStored = saveResult.saved
      } catch (storageError) {
        console.error('[HISTORY_SAVE_ERROR]', storageError?.message || storageError)
      }

      const normalized = {
        success: true,
        anomaly_detected: data.anomaly_detected,
        anomaly_score: data.anomaly_score,
        classification: data.classification,
        input: resolvedInput,
        timestamp: resolvedTimestamp,
      }

      this._setCached(fingerprint, normalized, historyStored)

      return {
        ok: true,
        data: normalized,
        historyStored,
        cached: false,
        deduped: false,
      }
    } catch (error) {
      if (timedOut || error?.name === 'AbortError') {
        return {
          ok: false,
          status: 504,
          message: 'Anomaly detection service timed out.',
        }
      }

      if (isConnectionError(error)) {
        return {
          ok: false,
          status: 503,
          message: 'Anomaly detection service is unavailable.',
        }
      }

      throw error
    } finally {
      clearTimeout(timeoutId)
    }
  }

  async detect(rawMetrics) {
    const input = normalizeMetricsInput(rawMetrics)
    const fingerprint = buildMetricFingerprint(input)

    // 1. Return fresh cached result if within TTL
    const cached = this._getFreshCached(fingerprint)
    if (cached) {
      this.stats.cacheHits += 1
      return {
        ok: true,
        data: cached.data,
        historyStored: false,
        cached: true,
        deduped: false,
      }
    }

    // 2. Reuse in-flight request if another caller is already checking identical metrics
    const existingPromise = this.inFlight.get(fingerprint)
    if (existingPromise) {
      this.stats.inFlightDedupes += 1
      const shared = await existingPromise
      if (!shared.ok) return shared
      return {
        ...shared,
        historyStored: false,
        cached: false,
        deduped: true,
      }
    }

    // 3. Issue a single FastAPI call and register it as in-flight
    const promise = this._callFastApi(input, fingerprint).finally(() => {
      this.inFlight.delete(fingerprint)
    })
    this.inFlight.set(fingerprint, promise)
    return promise
  }

  async getConfirmedAnomalyFlag(rawMetrics) {
    try {
      const result = await this.detect(rawMetrics)
      if (result.ok && typeof result.data?.anomaly_detected === 'boolean') {
        return result.data.anomaly_detected
      }
      return null
    } catch {
      return null
    }
  }

  getCacheStats() {
    return {
      ...this.stats,
      cacheSize: this.cache.size,
      inFlightSize: this.inFlight.size,
      ttlMs: this.ttlMs,
    }
  }
}

export const anomalyDetectionClient = new AnomalyDetectionClient()
