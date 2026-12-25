/**
 * Network Metrics Data Model for 6GNetAI.
 *
 * Defines the standard structure, allowed statuses, validation rules, and
 * factory helper for a single network metric reading. This keeps our data
 * consistent now (simulated data) and maps easily to a database schema later.
 */

export const NETWORK_STATUSES = Object.freeze([
  'Optimal',
  'Normal',
  'Warning',
  'Critical',
])

export const NETWORK_METRIC_SCHEMA = Object.freeze({
  downloadSpeed: {
    type: 'number',
    unit: 'Mbps',
    min: 0,
    description: 'Downlink data transfer speed from network to device.',
  },
  uploadSpeed: {
    type: 'number',
    unit: 'Mbps',
    min: 0,
    description: 'Uplink data transfer speed from device to network.',
  },
  latency: {
    type: 'number',
    unit: 'ms',
    min: 0,
    description: 'Round-trip time for a packet to travel to its destination and back.',
  },
  packetLoss: {
    type: 'number',
    unit: '%',
    min: 0,
    max: 100,
    description: 'Percentage of transmitted packets that failed to reach their destination.',
  },
  bandwidthUsage: {
    type: 'number',
    unit: '%',
    min: 0,
    max: 100,
    description: 'Percentage of total available network capacity currently in use.',
  },
  networkStatus: {
    type: 'string',
    enum: NETWORK_STATUSES,
    description: 'Overall health status derived from latency, packet loss, and bandwidth usage.',
  },
  timestamp: {
    type: 'string (ISO 8601)',
    description: 'UTC date and time when the metric reading was recorded.',
  },
})

const round = (value, decimals = 2) => {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value)

const parseTimestamp = (value) => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString()
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
  }
  return null
}

/**
 * Calculates a network status label from key performance thresholds.
 */
export function deriveNetworkStatus({ latency, packetLoss, bandwidthUsage }) {
  if (latency >= 35 || packetLoss >= 3 || bandwidthUsage >= 90) {
    return 'Critical'
  }
  if (latency >= 20 || packetLoss >= 1 || bandwidthUsage >= 80) {
    return 'Warning'
  }
  if (latency >= 12 || packetLoss >= 0.2 || bandwidthUsage >= 65) {
    return 'Normal'
  }
  return 'Optimal'
}

/**
 * Validates a raw network metric object against the model rules.
 * Returns { isValid: boolean, errors: string[] }.
 */
export function validateNetworkMetric(input) {
  const errors = []

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      isValid: false,
      errors: ['Metric data must be a plain object.'],
    }
  }

  // Validate non-negative numeric fields
  for (const field of ['downloadSpeed', 'uploadSpeed', 'latency']) {
    if (!isFiniteNumber(input[field])) {
      errors.push(`${field} must be a valid finite number.`)
    } else if (input[field] < 0) {
      errors.push(`${field} must be 0 or greater.`)
    }
  }

  // Validate percentage fields (0 to 100)
  for (const field of ['packetLoss', 'bandwidthUsage']) {
    if (!isFiniteNumber(input[field])) {
      errors.push(`${field} must be a valid finite number.`)
    } else if (input[field] < 0 || input[field] > 100) {
      errors.push(`${field} must be between 0 and 100.`)
    }
  }

  // Validate optional networkStatus if explicitly provided
  if (
    input.networkStatus !== undefined &&
    !NETWORK_STATUSES.includes(input.networkStatus)
  ) {
    errors.push(
      `networkStatus must be one of: ${NETWORK_STATUSES.join(', ')}.`,
    )
  }

  // Validate optional timestamp if explicitly provided
  if (input.timestamp !== undefined && parseTimestamp(input.timestamp) === null) {
    errors.push('timestamp must be a valid ISO date string or Date object.')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Creates a clean, validated Network Metric object.
 * Automatically derives networkStatus and defaults timestamp to now when omitted.
 */
export function createNetworkMetric(input) {
  const validation = validateNetworkMetric(input)
  if (!validation.isValid) {
    throw new Error(`Invalid network metric: ${validation.errors.join(' ')}`)
  }

  const downloadSpeed = round(input.downloadSpeed)
  const uploadSpeed = round(input.uploadSpeed)
  const latency = round(input.latency)
  const packetLoss = round(input.packetLoss)
  const bandwidthUsage = round(input.bandwidthUsage)

  const networkStatus =
    input.networkStatus ??
    deriveNetworkStatus({ latency, packetLoss, bandwidthUsage })

  const timestamp =
    input.timestamp !== undefined
      ? parseTimestamp(input.timestamp)
      : new Date().toISOString()

  return {
    downloadSpeed,
    uploadSpeed,
    latency,
    packetLoss,
    bandwidthUsage,
    networkStatus,
    timestamp,
  }
}
