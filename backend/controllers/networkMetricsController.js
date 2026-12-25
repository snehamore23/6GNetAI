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
