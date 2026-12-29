import { anomalyHistoryRepository } from '../repositories/anomalyHistoryRepository.js'
import { networkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'
import { anomalyDetectionClient } from '../services/anomalyDetectionClient.js'
import { generateNetworkMetric } from '../services/networkDataGenerator.js'
import { calculateNetworkHealth } from '../services/networkHealthService.js'
import { generateNetworkInsights } from '../services/networkInsightsService.js'

/**
 * GET /api/network/insights
 * Generates deterministic rule-based insights from current metrics, health score,
 * confirmed Isolation Forest anomaly status (via shared cached client),
 * historical analytics, and anomaly history.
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

    // Fetch optional supporting signals in parallel (reusing cached/in-flight anomaly result)
    const [anomalyDetected, analytics, anomalyStats] = await Promise.all([
      anomalyDetectionClient.getConfirmedAnomalyFlag(latestMetrics),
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
