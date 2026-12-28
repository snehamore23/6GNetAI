import config from '../config/env.js'
import { networkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'
import { generateNetworkMetric } from '../services/networkDataGenerator.js'
import { calculateNetworkHealth } from '../services/networkHealthService.js'

/**
 * Queries the Python FastAPI Isolation Forest API for the exact boolean
 * anomaly_detected result. Returns null cleanly when unavailable.
 * Never infers an anomaly from anomaly_score alone.
 */
async function fetchConfirmedAnomalyFlag(metrics) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), config.mlServiceTimeoutMs)

  try {
    const response = await fetch(`${config.mlServiceUrl}/api/anomaly-detection`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        download_speed: metrics.downloadSpeed,
        upload_speed: metrics.uploadSpeed,
        latency: metrics.latency,
        packet_loss: metrics.packetLoss,
        bandwidth_usage: metrics.bandwidthUsage,
      }),
      signal: controller.signal,
    })

    if (!response.ok) return null
    const data = await response.json()
    if (data?.success === true && typeof data.anomaly_detected === 'boolean') {
      return data.anomaly_detected
    }
    return null
  } catch {
    return null
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * GET /api/network/health
 * Computes weighted network health score (0–100), category, per-metric scores,
 * actionable recommendations, and confirmed Isolation Forest anomaly status
 * (true, false, or null when the ML service is unavailable).
 */
export async function getNetworkHealth(req, res, next) {
  try {
    // Reuse the latest recorded network metric reading if available; otherwise generate one
    let latestMetrics = null
    try {
      const history = await networkMetricsHistoryRepository.getHistory({ page: 1, limit: 1 })
      if (history.records.length > 0) {
        latestMetrics = history.records[0]
      }
    } catch {
      latestMetrics = null
    }

    if (!latestMetrics) {
      latestMetrics = generateNetworkMetric()
      try {
        await networkMetricsHistoryRepository.saveMetric(latestMetrics)
      } catch {
        // Ignore history write error so health scoring still succeeds
      }
    }

    const anomalyDetected = await fetchConfirmedAnomalyFlag(latestMetrics)
    const health = calculateNetworkHealth(latestMetrics, { anomalyDetected })

    return res.status(200).json({
      success: true,
      data: health,
      timestamp: health.timestamp,
    })
  } catch (error) {
    if (error?.statusCode === 422) {
      return res.status(422).json({
        success: false,
        status: 'error',
        message: 'Unable to compute health score from invalid metric values.',
      })
    }
    return next(error)
  }
}
