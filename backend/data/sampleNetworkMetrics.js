import { createNetworkMetric } from '../models/networkMetricModel.js'

/**
 * Sample simulated network metric readings for development and testing.
 * NOTE: All values are synthetic and do NOT represent live 6G network data.
 */
export const SAMPLE_NETWORK_METRICS = Object.freeze([
  createNetworkMetric({
    downloadSpeed: 912.4,
    uploadSpeed: 438.2,
    latency: 7.8,
    packetLoss: 0.05,
    bandwidthUsage: 46.5,
    timestamp: '2026-12-25T17:10:00.000Z',
  }),
  createNetworkMetric({
    downloadSpeed: 845.1,
    uploadSpeed: 392.7,
    latency: 10.4,
    packetLoss: 0.12,
    bandwidthUsage: 58.3,
    timestamp: '2026-12-25T17:15:00.000Z',
  }),
  createNetworkMetric({
    downloadSpeed: 734.8,
    uploadSpeed: 318.6,
    latency: 14.9,
    packetLoss: 0.35,
    bandwidthUsage: 71.2,
    timestamp: '2026-12-25T17:20:00.000Z',
  }),
  createNetworkMetric({
    downloadSpeed: 688.0,
    uploadSpeed: 289.4,
    latency: 17.6,
    packetLoss: 0.62,
    bandwidthUsage: 76.8,
    timestamp: '2026-12-25T17:25:00.000Z',
  }),
  createNetworkMetric({
    downloadSpeed: 542.3,
    uploadSpeed: 224.5,
    latency: 25.4,
    packetLoss: 1.45,
    bandwidthUsage: 84.9,
    timestamp: '2026-12-25T17:30:00.000Z',
  }),
  createNetworkMetric({
    downloadSpeed: 318.9,
    uploadSpeed: 126.2,
    latency: 42.8,
    packetLoss: 3.75,
    bandwidthUsage: 94.1,
    timestamp: '2026-12-25T17:35:00.000Z',
  }),
])
