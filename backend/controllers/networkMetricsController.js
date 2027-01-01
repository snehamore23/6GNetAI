import { SAMPLE_DEVICES } from '../data/sampleDevices.js'
import { networkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'
import { networkScenarioManager } from '../services/networkScenarioService.js'

/**
 * Network metrics controller.
 * Generates a fresh simulated network reading on each request (respecting any
 * active scenario from the Network Scenario Simulator), records it in the
 * bounded in-memory history store, and returns it in a consistent JSON envelope.
 */
export async function getNetworkMetrics(req, res, next) {
  try {
    const metrics = networkScenarioManager.generateCurrentMetric()

    // Persist reading without letting history errors break live monitoring
    try {
      await networkMetricsHistoryRepository.saveMetric(metrics)
    } catch (storageError) {
      console.error('[NETWORK_HISTORY_SAVE_ERROR]', storageError?.message || storageError)
    }

    return res.status(200).json({
      success: true,
      data: metrics,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * Bandwidth monitoring controller.
 * Reuses the active scenario (or default generateNetworkMetric()) and returns only bandwidth-related fields.
 */
export function getBandwidthMetrics(req, res, next) {
  try {
    const metrics = networkScenarioManager.generateCurrentMetric()

    res.status(200).json({
      success: true,
      data: {
        downloadSpeed: metrics.downloadSpeed,
        uploadSpeed: metrics.uploadSpeed,
        bandwidthUsage: metrics.bandwidthUsage,
        networkStatus: metrics.networkStatus,
        timestamp: metrics.timestamp,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    next(error)
  }
}

/**
 * Latency monitoring controller.
 * Reuses the active scenario (or default generateNetworkMetric()) and returns only latency-related fields.
 */
export function getLatencyMetrics(req, res, next) {
  try {
    const metrics = networkScenarioManager.generateCurrentMetric()

    res.status(200).json({
      success: true,
      data: {
        latency: metrics.latency,
        packetLoss: metrics.packetLoss,
        networkStatus: metrics.networkStatus,
        timestamp: metrics.timestamp,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    next(error)
  }
}

/**
 * Connected devices controller.
 * Returns fictional, simulated connected network devices along with summary counts.
 */
export function getConnectedDevices(req, res, next) {
  try {
    const devices = SAMPLE_DEVICES.map((device) => ({ ...device }))
    const totalDevices = devices.length
    const onlineDevices = devices.filter((d) => d.status === 'Online').length
    const offlineDevices = devices.filter((d) => d.status === 'Offline').length

    res.status(200).json({
      success: true,
      data: {
        totalDevices,
        onlineDevices,
        offlineDevices,
        devices,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    next(error)
  }
}
