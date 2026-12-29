import { networkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'
import { generateNetworkMetric } from './networkDataGenerator.js'

/**
 * Reuses the latest recorded network metric reading if available; otherwise
 * generates a fresh simulated metric and attempts to persist it without
 * failing the caller if history storage is unavailable.
 */
export async function getOrCreateLatestMetrics() {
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
      // Ignore history write error so callers (health/insights) still succeed
    }
  }

  return latestMetrics
}
