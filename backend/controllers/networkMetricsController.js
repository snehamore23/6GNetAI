import { SAMPLE_DEVICES } from '../data/sampleDevices.js'
import { generateNetworkMetric } from '../services/networkDataGenerator.js'

/**
 * Network metrics controller.
 * Generates a fresh simulated network reading on each request and returns it
 * in a consistent JSON envelope.
 */
export function getNetworkMetrics(req, res, next) {
  try {
    const metrics = generateNetworkMetric()

    res.status(200).json({
      success: true,
      data: metrics,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    next(error)
  }
}

/**
 * Bandwidth monitoring controller.
 * Reuses generateNetworkMetric() and returns only bandwidth-related fields.
 */
export function getBandwidthMetrics(req, res, next) {
  try {
    const metrics = generateNetworkMetric()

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
 * Reuses generateNetworkMetric() and returns only latency-related fields.
 */
export function getLatencyMetrics(req, res, next) {
  try {
    const metrics = generateNetworkMetric()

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
