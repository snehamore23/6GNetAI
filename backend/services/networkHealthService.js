/**
 * Network Health Scoring & Intelligent Recommendations Service for 6GNetAI.
 *
 * Weights (sum = 1.00):
 * - downloadSpeed : 20%
 * - uploadSpeed   : 15%
 * - latency       : 25%
 * - packetLoss    : 20%
 * - bandwidthUsage: 20%
 *
 * Health Categories:
 * - 90–100: Excellent
 * - 75–89 : Good
 * - 50–74 : Fair
 * -  0–49 : Poor
 */

export const HEALTH_WEIGHTS = Object.freeze({
  downloadSpeed: 0.2,
  uploadSpeed: 0.15,
  latency: 0.25,
  packetLoss: 0.2,
  bandwidthUsage: 0.2,
})

// Anchor points [value, score] for smooth piecewise-linear scoring (clamped 0–100)
export const HEALTH_ANCHORS = Object.freeze({
  downloadSpeed: [
    [0, 0],
    [250, 25],
    [500, 58],
    [700, 82],
    [850, 100],
  ],
  uploadSpeed: [
    [0, 0],
    [100, 25],
    [200, 55],
    [300, 80],
    [400, 100],
  ],
  latency: [
    [10, 100],
    [15, 88],
    [25, 60],
    [40, 28],
    [70, 0],
  ],
  packetLoss: [
    [0.1, 100],
    [0.5, 85],
    [1.5, 60],
    [3.0, 28],
    [6.0, 0],
  ],
  bandwidthUsage: [
    [55, 100],
    [70, 85],
    [82, 60],
    [92, 25],
    [100, 0],
  ],
})

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value)

function interpolateScore(value, anchors) {
  if (value <= anchors[0][0]) return anchors[0][1]
  const last = anchors[anchors.length - 1]
  if (value >= last[0]) return last[1]

  for (let i = 0; i < anchors.length - 1; i += 1) {
    const [x0, y0] = anchors[i]
    const [x1, y1] = anchors[i + 1]
    if (value >= x0 && value <= x1) {
      const ratio = (value - x0) / (x1 - x0)
      return y0 + ratio * (y1 - y0)
    }
  }
  return last[1]
}

export function getHealthCategory(score) {
  if (score >= 90) return 'Excellent'
  if (score >= 75) return 'Good'
  if (score >= 50) return 'Fair'
  return 'Poor'
}

export function validateHealthMetrics(metrics) {
  const errors = []
  if (!metrics || typeof metrics !== 'object' || Array.isArray(metrics)) {
    return { isValid: false, errors: ['Metrics must be a plain object.'] }
  }

  for (const field of ['downloadSpeed', 'uploadSpeed']) {
    if (!isFiniteNumber(metrics[field]) || metrics[field] < 0) {
      errors.push(`${field} must be a finite number >= 0.`)
    }
  }
  if (!isFiniteNumber(metrics.latency) || metrics.latency <= 0) {
    errors.push('latency must be a finite number > 0.')
  }
  for (const field of ['packetLoss', 'bandwidthUsage']) {
    if (!isFiniteNumber(metrics[field]) || metrics[field] < 0 || metrics[field] > 100) {
      errors.push(`${field} must be a finite number between 0 and 100.`)
    }
  }

  return { isValid: errors.length === 0, errors }
}

/**
 * Generates deduplicated, non-contradictory actionable recommendations
 * based on actual metric values and confirmed Isolation Forest status.
 */
export function generateRecommendations(metrics, anomalyDetected = null) {
  const recs = new Map()

  const add = (id, category, severity, message) => {
    if (!recs.has(id)) {
      recs.set(id, { id, category, severity, message })
    }
  }

  // Confirmed AI anomaly ONLY (never inferred from anomaly_score)
  if (anomalyDetected === true) {
    add(
      'anomaly-confirmed',
      'AI Anomaly',
      'critical',
      'Isolation Forest confirmed a network anomaly. Investigate unusual traffic patterns and recent metric spikes.',
    )
  }

  // Latency
  if (metrics.latency >= 35) {
    add(
      'latency-high',
      'Latency',
      'critical',
      'Critical network latency detected. Investigate network delay, queue buildup, and congestion immediately.',
    )
  } else if (metrics.latency >= 20) {
    add(
      'latency-elevated',
      'Latency',
      'warning',
      'Elevated latency observed. Check for network delay, routing overhead, or local congestion.',
    )
  }

  // Packet loss
  if (metrics.packetLoss >= 3) {
    add(
      'packet-loss-high',
      'Packet Loss',
      'critical',
      'Severe packet loss detected. Check network stability, signal interference, and link quality.',
    )
  } else if (metrics.packetLoss >= 1) {
    add(
      'packet-loss-elevated',
      'Packet Loss',
      'warning',
      'Noticeable packet loss detected. Monitor connection stability and link reliability.',
    )
  }

  // Bandwidth usage
  if (metrics.bandwidthUsage >= 90) {
    add(
      'bandwidth-critical',
      'Bandwidth',
      'critical',
      'Bandwidth usage is near saturation. Investigate heavy consumers and relieve link congestion.',
    )
  } else if (metrics.bandwidthUsage >= 80) {
    add(
      'bandwidth-high',
      'Bandwidth',
      'warning',
      'High bandwidth usage detected. Monitor for saturation and balance active traffic loads.',
    )
  }

  // Download speed
  if (metrics.downloadSpeed < 450) {
    add(
      'download-critical',
      'Download Speed',
      'critical',
      'Critically low download speed. Check available bandwidth capacity and network load.',
    )
  } else if (metrics.downloadSpeed < 650) {
    add(
      'download-low',
      'Download Speed',
      'warning',
      'Below-optimal download speed. Review available downlink capacity and concurrent traffic.',
    )
  }

  // Upload speed
  if (metrics.uploadSpeed < 170) {
    add(
      'upload-critical',
      'Upload Speed',
      'critical',
      'Critically low upload speed. Review outbound upload traffic and uplink congestion.',
    )
  } else if (metrics.uploadSpeed < 260) {
    add(
      'upload-low',
      'Upload Speed',
      'warning',
      'Reduced upload speed detected. Review active upload traffic and uplink utilization.',
    )
  }

  // Sort critical -> warning -> info
  const severityOrder = { critical: 0, warning: 1, info: 2 }
  const list = [...recs.values()].sort(
    (a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3),
  )

  if (list.length === 0) {
    list.push({
      id: 'healthy-baseline',
      category: 'Status',
      severity: 'info',
      message: 'All network metrics are operating within healthy thresholds. Continue routine monitoring.',
    })
  }

  return list
}

/**
 * Calculates weighted network health score (0–100), category, per-metric
 * scores, and actionable recommendations.
 */
export function calculateNetworkHealth(metrics, { anomalyDetected = null } = {}) {
  const validation = validateHealthMetrics(metrics)
  if (!validation.isValid) {
    const error = new Error(`Invalid metrics for health scoring: ${validation.errors.join(' ')}`)
    error.statusCode = 422
    throw error
  }

  const metricScores = {
    downloadSpeed: Math.round(clamp(interpolateScore(metrics.downloadSpeed, HEALTH_ANCHORS.downloadSpeed), 0, 100)),
    uploadSpeed: Math.round(clamp(interpolateScore(metrics.uploadSpeed, HEALTH_ANCHORS.uploadSpeed), 0, 100)),
    latency: Math.round(clamp(interpolateScore(metrics.latency, HEALTH_ANCHORS.latency), 0, 100)),
    packetLoss: Math.round(clamp(interpolateScore(metrics.packetLoss, HEALTH_ANCHORS.packetLoss), 0, 100)),
    bandwidthUsage: Math.round(clamp(interpolateScore(metrics.bandwidthUsage, HEALTH_ANCHORS.bandwidthUsage), 0, 100)),
  }

  const weighted =
    metricScores.downloadSpeed * HEALTH_WEIGHTS.downloadSpeed +
    metricScores.uploadSpeed * HEALTH_WEIGHTS.uploadSpeed +
    metricScores.latency * HEALTH_WEIGHTS.latency +
    metricScores.packetLoss * HEALTH_WEIGHTS.packetLoss +
    metricScores.bandwidthUsage * HEALTH_WEIGHTS.bandwidthUsage

  const healthScore = Math.round(clamp(weighted, 0, 100))
  const healthCategory = getHealthCategory(healthScore)
  const normalizedAnomaly =
    anomalyDetected === true ? true : anomalyDetected === false ? false : null

  return {
    healthScore,
    healthCategory,
    metricScores,
    recommendations: generateRecommendations(metrics, normalizedAnomaly),
    anomalyDetected: normalizedAnomaly,
    timestamp: new Date().toISOString(),
  }
}
