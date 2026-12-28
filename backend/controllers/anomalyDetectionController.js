import config from '../config/env.js'
import { anomalyHistoryRepository } from '../repositories/anomalyHistoryRepository.js'

/**
 * Checks whether an error returned by fetch represents a network/connection failure.
 */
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

/**
 * Safely parses a JSON response body, returning null if the body is not valid JSON.
 */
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

/**
 * Anomaly detection controller.
 * Expects req.body to be validated and sanitized by validatePredictionInput.
 * Forwards network metrics to the Python FastAPI ML service (POST /api/anomaly-detection)
 * and returns a clean JSON response without exposing stack traces or internal URLs.
 */
export async function detectNetworkAnomaly(req, res, next) {
  const targetUrl = `${config.mlServiceUrl}/api/anomaly-detection`
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, config.mlServiceTimeoutMs)

  try {
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(req.body),
      signal: controller.signal,
    })

    const data = await parseJsonSafely(response)

    if (response.status === 422) {
      return res.status(422).json({
        success: false,
        status: 'error',
        message: 'Invalid network metrics input.',
        details: data?.detail ?? null,
      })
    }

    if (response.status === 503) {
      return res.status(503).json({
        success: false,
        status: 'error',
        message: 'Anomaly detection service is unavailable.',
      })
    }

    if (!response.ok) {
      return res.status(502).json({
        success: false,
        status: 'error',
        message: 'Received an unexpected response from the anomaly detection service.',
      })
    }

    const validClassification =
      data?.classification === 'Normal' || data?.classification === 'Anomaly'

    if (
      !data ||
      data.success !== true ||
      typeof data.anomaly_detected !== 'boolean' ||
      typeof data.anomaly_score !== 'number' ||
      !Number.isFinite(data.anomaly_score) ||
      !validClassification
    ) {
      return res.status(502).json({
        success: false,
        status: 'error',
        message: 'Received an invalid response from the anomaly detection service.',
      })
    }

    const resolvedInput = data.input ?? req.body
    const resolvedTimestamp = data.timestamp || new Date().toISOString()

    // Persist ONLY verified real Isolation Forest responses (never fail detection if storage errors)
    let historyStored = false
    try {
      const saveResult = await anomalyHistoryRepository.saveDetection({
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

    return res.status(200).json({
      success: true,
      anomaly_detected: data.anomaly_detected,
      anomaly_score: data.anomaly_score,
      classification: data.classification,
      input: resolvedInput,
      timestamp: resolvedTimestamp,
      history_stored: historyStored,
    })
  } catch (error) {
    if (timedOut || error?.name === 'AbortError') {
      return res.status(504).json({
        success: false,
        status: 'error',
        message: 'Anomaly detection service timed out.',
      })
    }

    if (isConnectionError(error)) {
      return res.status(503).json({
        success: false,
        status: 'error',
        message: 'Anomaly detection service is unavailable.',
      })
    }

    return next(error)
  } finally {
    clearTimeout(timeoutId)
  }
}
