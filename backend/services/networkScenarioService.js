import { createNetworkMetric } from '../models/networkMetricModel.js'
import { generateNetworkMetric } from './networkDataGenerator.js'

/**
 * Simulated network scenarios for the Network Scenario Simulator.
 * All metric ranges are synthetic and do NOT represent real network traffic
 * or live 6G connectivity.
 */
export const NETWORK_SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'normal',
    name: 'Normal Network',
    description: 'Balanced simulated throughput, low latency, and minimal packet loss.',
    severity: 'normal',
    ranges: Object.freeze({
      downloadSpeed: Object.freeze([680, 830]),
      uploadSpeed: Object.freeze([270, 375]),
      latency: Object.freeze([12.2, 19.2]),
      packetLoss: Object.freeze([0.22, 0.85]),
      bandwidthUsage: Object.freeze([65.2, 78.5]),
    }),
  }),
  Object.freeze({
    id: 'high_traffic',
    name: 'High Traffic',
    description: 'Heavy simulated demand pushing bandwidth utilization and delay upward.',
    severity: 'warning',
    ranges: Object.freeze({
      downloadSpeed: Object.freeze([460, 620]),
      uploadSpeed: Object.freeze([170, 250]),
      latency: Object.freeze([20.5, 31.0]),
      packetLoss: Object.freeze([1.05, 2.3]),
      bandwidthUsage: Object.freeze([82.0, 89.2]),
    }),
  }),
  Object.freeze({
    id: 'critical_congestion',
    name: 'Critical Congestion',
    description: 'Severe simulated saturation with sharp throughput drops and high delay.',
    severity: 'critical',
    ranges: Object.freeze({
      downloadSpeed: Object.freeze([150, 380]),
      uploadSpeed: Object.freeze([55, 145]),
      latency: Object.freeze([42.0, 72.0]),
      packetLoss: Object.freeze([3.8, 8.2]),
      bandwidthUsage: Object.freeze([92.0, 99.2]),
    }),
  }),
  Object.freeze({
    id: 'latency_spike',
    name: 'Latency Spike',
    description: 'Sudden simulated round-trip delay surge while bandwidth stays moderate.',
    severity: 'critical',
    ranges: Object.freeze({
      downloadSpeed: Object.freeze([520, 720]),
      uploadSpeed: Object.freeze([210, 320]),
      latency: Object.freeze([55.0, 115.0]),
      packetLoss: Object.freeze([0.6, 1.8]),
      bandwidthUsage: Object.freeze([62.0, 78.0]),
    }),
  }),
  Object.freeze({
    id: 'packet_loss',
    name: 'Packet Loss',
    description: 'Elevated simulated packet drops simulating degraded link stability.',
    severity: 'critical',
    ranges: Object.freeze({
      downloadSpeed: Object.freeze([420, 660]),
      uploadSpeed: Object.freeze([180, 290]),
      latency: Object.freeze([18.0, 30.0]),
      packetLoss: Object.freeze([4.5, 12.0]),
      bandwidthUsage: Object.freeze([64.0, 79.0]),
    }),
  }),
])

const SCENARIO_MAP = new Map(NETWORK_SCENARIOS.map((scenario) => [scenario.id, scenario]))

const randomInRange = ([min, max]) => min + Math.random() * (max - min)

function toPublicScenario(scenario) {
  if (!scenario) return null
  return {
    id: scenario.id,
    name: scenario.name,
    description: scenario.description,
    severity: scenario.severity,
  }
}

export function getScenarioById(scenarioId) {
  if (typeof scenarioId !== 'string') return null
  return SCENARIO_MAP.get(scenarioId) ?? null
}

export function listScenarios() {
  return NETWORK_SCENARIOS.map((scenario) => toPublicScenario(scenario))
}

export function generateMetricForScenario(scenarioId) {
  const scenario = getScenarioById(scenarioId)
  if (!scenario) {
    throw new Error(`Unknown network scenario "${scenarioId}".`)
  }

  return createNetworkMetric({
    downloadSpeed: randomInRange(scenario.ranges.downloadSpeed),
    uploadSpeed: randomInRange(scenario.ranges.uploadSpeed),
    latency: randomInRange(scenario.ranges.latency),
    packetLoss: randomInRange(scenario.ranges.packetLoss),
    bandwidthUsage: randomInRange(scenario.ranges.bandwidthUsage),
    timestamp: new Date().toISOString(),
  })
}

/**
 * Manages the active simulated network scenario in memory.
 * NOTE: Scenario state is temporary and resets when the backend restarts.
 */
export class NetworkScenarioManager {
  constructor() {
    this.activeScenario = null
    this.startedAt = null
  }

  getState() {
    return {
      active: this.activeScenario !== null,
      mode: this.activeScenario ? 'scenario' : 'default',
      scenario: toPublicScenario(this.activeScenario),
      startedAt: this.startedAt,
      storage: 'in-memory',
      temporary: true,
      scenarios: listScenarios(),
    }
  }

  startScenario(scenarioId) {
    const scenario = getScenarioById(scenarioId)
    if (!scenario) {
      const validIds = NETWORK_SCENARIOS.map((s) => s.id).join(', ')
      const error = new Error(`Invalid scenario "${scenarioId}". Must be one of: ${validIds}.`)
      error.statusCode = 400
      throw error
    }

    this.activeScenario = scenario
    this.startedAt = new Date().toISOString()
    return this.getState()
  }

  resetScenario() {
    this.activeScenario = null
    this.startedAt = null
    return this.getState()
  }

  generateCurrentMetric() {
    if (this.activeScenario) {
      return generateMetricForScenario(this.activeScenario.id)
    }
    return generateNetworkMetric()
  }
}

export const networkScenarioManager = new NetworkScenarioManager()
