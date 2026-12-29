import { networkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'
import { anomalyDetectionClient } from '../services/anomalyDetectionClient.js'
import { generateNetworkMetric } from '../services/networkDataGenerator.js'
import { calculateNetworkHealth } from '../services/networkHealthService.js'

/**
 * GET /api/network/health
 * Computes weighted network health score (0–100), category, per-metric scores,
 * actionable recommendations, and confirmed Isolation Forest anomaly status
 * (true, false, or null when unavailable).
 * Reuses anomalyDetectionClient cache/in-flight deduplication to avoid duplicate
 * FastAPI calls for identical metric readings.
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

    const anomalyDetected = await anomalyDetectionClient.getConfirmedAnomalyFlag(latestMetrics)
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
