import {
  NETWORK_STATUSES,
  createNetworkMetric,
} from '../models/networkMetricModel.js'

/**
 * Value ranges for each simulated network condition.
 * Ranges align with deriveNetworkStatus() thresholds in networkMetricModel.js
 * so createNetworkMetric() automatically derives the matching status label.
 */
const CONDITION_PROFILES = Object.freeze({
  Optimal: {
    weight: 0.25,
    downloadSpeed: [840, 980],
    uploadSpeed: [380, 490],
    latency: [5.5, 11.5],
    packetLoss: [0.0, 0.18],
    bandwidthUsage: [35, 63],
  },
  Normal: {
    weight: 0.3,
    downloadSpeed: [650, 830],
    uploadSpeed: [260, 375],
    latency: [12.2, 19.5],
    packetLoss: [0.22, 0.95],
    bandwidthUsage: [65.2, 79.2],
  },
  Warning: {
    weight: 0.25,
    downloadSpeed: [460, 640],
    uploadSpeed: [170, 255],
    latency: [20.2, 34.2],
    packetLoss: [1.05, 2.88],
    bandwidthUsage: [80.2, 89.4],
  },
  Critical: {
    weight: 0.2,
    downloadSpeed: [150, 430],
    uploadSpeed: [55, 165],
    latency: [35.5, 72.0],
    packetLoss: [3.1, 8.2],
    bandwidthUsage: [90.2, 99.2],
  },
})

const randomInRange = ([min, max]) => min + Math.random() * (max - min)

/**
 * Randomly selects a network condition using the profile weights above.
 */
function pickRandomCondition() {
  const roll = Math.random()
  let cumulative = 0

  for (const status of NETWORK_STATUSES) {
    cumulative += CONDITION_PROFILES[status].weight
    if (roll < cumulative) {
      return status
    }
  }

  return NETWORK_STATUSES[NETWORK_STATUSES.length - 1]
}

/**
 * Generates a single validated, simulated network metric reading.
 *
 * @param {'Optimal' | 'Normal' | 'Warning' | 'Critical'} [condition]
 *   Optional condition to simulate. When omitted, one is picked at random.
 * @returns {object} A validated network metric object.
 */
export function generateNetworkMetric(condition) {
  let targetCondition = condition

  if (targetCondition === undefined) {
    targetCondition = pickRandomCondition()
  } else if (!NETWORK_STATUSES.includes(targetCondition)) {
    throw new Error(
      `Invalid network condition "${targetCondition}". Must be one of: ${NETWORK_STATUSES.join(', ')}.`,
    )
  }

  const profile = CONDITION_PROFILES[targetCondition]

  return createNetworkMetric({
    downloadSpeed: randomInRange(profile.downloadSpeed),
    uploadSpeed: randomInRange(profile.uploadSpeed),
    latency: randomInRange(profile.latency),
    packetLoss: randomInRange(profile.packetLoss),
    bandwidthUsage: randomInRange(profile.bandwidthUsage),
    timestamp: new Date().toISOString(),
  })
}
