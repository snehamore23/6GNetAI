import config from '../config/env.js'
import { anomalyHistoryRepository } from '../repositories/anomalyHistoryRepository.js'
import { networkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'
import { generateNetworkMetric } from '../services/networkDataGenerator.js'
import { calculateNetworkHealth } from '../services/networkHealthService.js'
import { generateNetworkInsights } from '../services/networkInsightsService.js'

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
 * GET /api/network/insights
 * Generates deterministic rule-based insights from current metrics, health score,
 * confirmed Isolation Forest anomaly status, historical analytics, and anomaly history.
 * Gracefully degrades when any optional downstream source is unavailable.
 */
export async function getNetworkInsights(req, res, next) {
  try {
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
        // Ignore history write error so insights still succeed
      }
    }

    // Fetch optional supporting signals in parallel without failing the whole request
    const [anomalyDetected, analytics, anomalyStats] = await Promise.all([
      fetchConfirmedAnomalyFlag(latestMetrics),
      networkMetricsHistoryRepository.getAnalytics().catch(() => null),
      anomalyHistoryRepository.getStats().catch(() => null),
    ])

    const health = calculateNetworkHealth(latestMetrics, { anomalyDetected })
    const insights = generateNetworkInsights({
      metrics: latestMetrics,
      health,
      analytics,
      anomalyStats,
    })

    return res.status(200).json({
      success: true,
      data: insights,
      timestamp: insights.timestamp,
    })
  } catch (error) {
    if (error?.statusCode === 422) {
      return res.status(422).json({
        success: false,
        status: 'error',
        message: 'Unable to generate insights from invalid metric values.',
      })
    }
    return next(error)
  }
}
