import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  NETWORK_STATUSES,
  createNetworkMetric,
  deriveNetworkStatus,
  validateNetworkMetric,
} from '../models/networkMetricModel.js'
import { generateNetworkMetric } from '../services/networkDataGenerator.js'
import {
  createAnomalyHistoryRecord,
  validateAnomalyHistoryRecord,
} from '../models/anomalyHistoryModel.js'
import { InMemoryAnomalyHistoryRepository } from '../repositories/anomalyHistoryRepository.js'
import { InMemoryNetworkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'
import {
  HEALTH_WEIGHTS,
  calculateNetworkHealth,
} from '../services/networkHealthService.js'
import { generateNetworkInsights } from '../services/networkInsightsService.js'
import { AnomalyDetectionClient } from '../services/anomalyDetectionClient.js'
import {
  NETWORK_SCENARIOS,
  NetworkScenarioManager,
  generateMetricForScenario,
} from '../services/networkScenarioService.js'

const VALID_METRICS = {
  downloadSpeed: 760,
  uploadSpeed: 340,
  latency: 14,
  packetLoss: 0.4,
  bandwidthUsage: 66,
}

const VALID_SNAKE = {
  download_speed: 760,
  upload_speed: 340,
  latency: 14,
  packet_loss: 0.4,
  bandwidth_usage: 66,
}

describe('Network Metric Model & Generator', () => {
  it('validates and normalizes a valid metric with auto-derived status', () => {
    const metric = createNetworkMetric(VALID_METRICS)
    assert.equal(validateNetworkMetric(metric).isValid, true)
    assert.ok(NETWORK_STATUSES.includes(metric.networkStatus))
    assert.ok(!Number.isNaN(Date.parse(metric.timestamp)))
  })

  it('derives all four network status thresholds accurately', () => {
    assert.equal(deriveNetworkStatus({ latency: 8, packetLoss: 0.1, bandwidthUsage: 50 }), 'Optimal')
    assert.equal(deriveNetworkStatus({ latency: 15, packetLoss: 0.4, bandwidthUsage: 70 }), 'Normal')
    assert.equal(deriveNetworkStatus({ latency: 25, packetLoss: 1.5, bandwidthUsage: 82 }), 'Warning')
    assert.equal(deriveNetworkStatus({ latency: 40, packetLoss: 3.5, bandwidthUsage: 94 }), 'Critical')
  })

  it('rejects invalid metrics', () => {
    const result = validateNetworkMetric({
      downloadSpeed: -5,
      uploadSpeed: 100,
      latency: 10,
      packetLoss: 120,
      bandwidthUsage: Number.NaN,
      networkStatus: 'Unknown',
      timestamp: 'not-a-date',
    })
    assert.equal(result.isValid, false)
    assert.equal(result.errors.length, 5)
    assert.throws(() => createNetworkMetric({ downloadSpeed: 100 }))
  })

  it('generates valid readings across all four conditions', () => {
    for (const status of NETWORK_STATUSES) {
      const m = generateNetworkMetric(status)
      assert.equal(validateNetworkMetric(m).isValid, true)
      assert.equal(m.networkStatus, status)
    }
    const batch = Array.from({ length: 20 }, () => generateNetworkMetric())
    assert.equal(batch.every((m) => validateNetworkMetric(m).isValid), true)
    assert.throws(() => generateNetworkMetric('InvalidCondition'))
  })
})

describe('Anomaly History Model & Repository', () => {
  it('validates classification consistency', () => {
    const bad = validateAnomalyHistoryRecord({
      anomaly_detected: true,
      anomaly_score: 0.2,
      classification: 'Normal',
      ...VALID_SNAKE,
    })
    assert.equal(bad.isValid, false)
    assert.throws(() =>
      createAnomalyHistoryRecord({
        anomaly_detected: false,
        anomaly_score: -0.1,
        classification: 'Anomaly',
        ...VALID_SNAKE,
      })
    )
  })

  it('prevents duplicate fingerprints, filters, paginates, and computes stats', async () => {
    const repo = new InMemoryAnomalyHistoryRepository({ maxRecords: 5 })
    const r1 = await repo.saveDetection({
      anomaly_detected: false,
      anomaly_score: -0.12,
      classification: 'Normal',
      ...VALID_SNAKE,
      timestamp: '2026-12-29T10:00:00.000Z',
    })
    assert.equal(r1.saved, true)

    const dup = await repo.saveDetection({
      anomaly_detected: false,
      anomaly_score: -0.12,
      classification: 'Normal',
      ...VALID_SNAKE,
      timestamp: '2026-12-29T10:05:00.000Z',
    })
    assert.equal(dup.saved, false)
    assert.equal(dup.duplicate, true)

    await repo.saveDetection({
      anomaly_detected: true,
      anomaly_score: 0.25,
      classification: 'Anomaly',
      download_speed: 250,
      upload_speed: 90,
      latency: 55,
      packet_loss: 4.5,
      bandwidth_usage: 95,
      timestamp: '2026-12-29T10:10:00.000Z',
    })

    const stats = await repo.getStats()
    assert.deepEqual(stats, {
      totalDetections: 2,
      normalReadings: 1,
      anomaliesDetected: 1,
      anomalyPercentage: 50,
      normalPercentage: 50,
    })

    const onlyAnomaly = await repo.getHistory({ classification: 'Anomaly' })
    assert.equal(onlyAnomaly.records.length, 1)
    assert.equal(onlyAnomaly.records[0].classification, 'Anomaly')

    const paged = await repo.getHistory({ page: 1, limit: 1 })
    assert.equal(paged.records.length, 1)
    assert.equal(paged.pagination.totalPages, 2)
    assert.equal(paged.pagination.hasNextPage, true)

    repo.available = false
    await assert.rejects(() => repo.getHistory(), (err) => err.statusCode === 503)
  })
})

describe('Network Metrics History Repository', () => {
  it('prevents duplicate consecutive readings, evicts FIFO, and computes exact analytics', async () => {
    const repo = new InMemoryNetworkMetricsHistoryRepository({ maxRecords: 2 })
    const m1 = { downloadSpeed: 900, uploadSpeed: 400, latency: 8, packetLoss: 0.1, bandwidthUsage: 45, networkStatus: 'Optimal', timestamp: '2026-12-29T10:00:00.000Z' }
    const m2 = { downloadSpeed: 700, uploadSpeed: 300, latency: 15, packetLoss: 0.5, bandwidthUsage: 70, networkStatus: 'Normal', timestamp: '2026-12-29T10:01:00.000Z' }
    const m3 = { downloadSpeed: 500, uploadSpeed: 200, latency: 25, packetLoss: 1.5, bandwidthUsage: 85, networkStatus: 'Warning', timestamp: '2026-12-29T10:02:00.000Z' }

    assert.equal((await repo.saveMetric(m1)).saved, true)
    assert.equal((await repo.saveMetric({ ...m1, timestamp: '2026-12-29T10:00:05.000Z' })).duplicate, true)
    await repo.saveMetric(m2)
    await repo.saveMetric(m3)

    const history = await repo.getHistory()
    assert.equal(history.pagination.total, 2)
    assert.equal(history.records[0].networkStatus, 'Warning')

    const analytics = await repo.getAnalytics()
    assert.equal(analytics.averages.downloadSpeed, 600)
    assert.equal(analytics.averages.uploadSpeed, 250)
    assert.equal(analytics.statusDistribution.Optimal, 0)
    assert.equal(analytics.statusDistribution.Normal, 1)
    assert.equal(analytics.statusDistribution.Warning, 1)

    repo.available = false
    await assert.rejects(() => repo.getAnalytics(), (err) => err.statusCode === 503)
  })
})

describe('Network Health Scoring & Insights Services', () => {
  it('uses weights summing to 1.0 and clamps scores to [0, 100]', () => {
    const sum = Object.values(HEALTH_WEIGHTS).reduce((a, v) => a + v, 0)
    assert.ok(Math.abs(sum - 1.0) < 1e-9)
    assert.equal(calculateNetworkHealth({ downloadSpeed: 0, uploadSpeed: 0, latency: 500, packetLoss: 100, bandwidthUsage: 100 }).healthScore, 0)
    assert.equal(calculateNetworkHealth({ downloadSpeed: 5000, uploadSpeed: 5000, latency: 0.1, packetLoss: 0, bandwidthUsage: 0 }).healthScore, 100)
  })

  it('classifies Excellent/Poor health and never invents anomalies when null', () => {
    const exc = calculateNetworkHealth(
      { downloadSpeed: 930, uploadSpeed: 440, latency: 7, packetLoss: 0.05, bandwidthUsage: 42 },
      { anomalyDetected: null }
    )
    assert.equal(exc.healthCategory, 'Excellent')
    assert.equal(exc.anomalyDetected, null)
    assert.ok(!exc.recommendations.some((r) => r.id === 'anomaly-confirmed'))

    const poor = calculateNetworkHealth(
      { downloadSpeed: 200, uploadSpeed: 80, latency: 65, packetLoss: 5.5, bandwidthUsage: 96 },
      { anomalyDetected: true }
    )
    assert.equal(poor.healthCategory, 'Poor')
    assert.equal(poor.recommendations[0].id, 'anomaly-confirmed')

    const insights = generateNetworkInsights({
      metrics: { downloadSpeed: 200, uploadSpeed: 80, latency: 65, packetLoss: 5.5, bandwidthUsage: 96 },
      health: poor,
      analytics: { totalReadings: 5, averages: { downloadSpeed: 700, uploadSpeed: 300, latency: 18, packetLoss: 0.6, bandwidthUsage: 68 } },
      anomalyStats: { totalDetections: 5, anomaliesDetected: 4, anomalyPercentage: 80 },
    })
    assert.equal(insights.analysisType, 'rule-based')
    assert.equal(insights.anomalyInsights.status, 'confirmed_anomaly')
    assert.ok(insights.recommendations.some((r) => r.id === 'recurring-anomalies'))
    assert.ok(!insights.recommendations.some((r) => r.id === 'healthy-baseline'))
  })

  it('rejects invalid health metric values with statusCode 422', () => {
    assert.throws(
      () => calculateNetworkHealth({ downloadSpeed: -1, uploadSpeed: 100, latency: 10, packetLoss: 0, bandwidthUsage: 50 }),
      (err) => err.statusCode === 422
    )
  })
})

describe('AnomalyDetectionClient Caching & Deduplication', () => {
  it('deduplicates concurrent calls, hits cache, expires stale entries, and avoids caching failures', async () => {
    const repo = new InMemoryAnomalyHistoryRepository()
    let calls = 0
    let fail = false
    let score = -0.1

    const client = new AnomalyDetectionClient({
      mlServiceUrl: 'http://mock-ml',
      ttlMs: 80,
      historyRepository: repo,
      fetchImpl: async (_url, opts) => {
        calls += 1
        await new Promise((r) => setTimeout(r, 20))
        if (fail) {
          throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } })
        }
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: true,
            anomaly_detected: score > 0,
            anomaly_score: score,
            classification: score > 0 ? 'Anomaly' : 'Normal',
            input: JSON.parse(opts.body),
            timestamp: new Date().toISOString(),
          }),
        }
      },
    })

    const [a, b, c] = await Promise.all([
      client.detect(VALID_SNAKE),
      client.getConfirmedAnomalyFlag(VALID_SNAKE),
      client.getConfirmedAnomalyFlag(VALID_SNAKE),
    ])
    assert.equal(calls, 1)
    assert.equal(a.ok, true)
    assert.equal(b, false)
    assert.equal(c, false)
    assert.equal((await repo.getStats()).totalDetections, 1)

    const hit = await client.detect(VALID_SNAKE)
    assert.equal(hit.cached, true)
    assert.equal(calls, 1)

    score = 0.3
    await new Promise((r) => setTimeout(r, 110))
    const refreshed = await client.detect(VALID_SNAKE)
    assert.equal(refreshed.cached, false)
    assert.equal(calls, 2)
    assert.equal(refreshed.data.anomaly_detected, true)

    const other = { ...VALID_SNAKE, latency: 42 }
    fail = true
    const errRes = await client.detect(other)
    assert.equal(errRes.ok, false)
    assert.equal(errRes.status, 503)
    fail = false
    score = -0.05
    const recovered = await client.detect(other)
    assert.equal(recovered.ok, true)
    assert.equal(recovered.data.classification, 'Normal')
  })
})

describe('Network Scenario Simulator Service', () => {
  it('supports all five required scenarios with validated metrics within defined ranges', () => {
    const ids = NETWORK_SCENARIOS.map((s) => s.id)
    assert.deepEqual(ids, [
      'normal',
      'high_traffic',
      'critical_congestion',
      'latency_spike',
      'packet_loss',
    ])

    for (const scenario of NETWORK_SCENARIOS) {
      for (let i = 0; i < 10; i += 1) {
        const m = generateMetricForScenario(scenario.id)
        assert.equal(validateNetworkMetric(m).isValid, true)
        assert.ok(m.downloadSpeed >= scenario.ranges.downloadSpeed[0] - 0.01 && m.downloadSpeed <= scenario.ranges.downloadSpeed[1] + 0.01)
        assert.ok(m.uploadSpeed >= scenario.ranges.uploadSpeed[0] - 0.01 && m.uploadSpeed <= scenario.ranges.uploadSpeed[1] + 0.01)
        assert.ok(m.latency >= scenario.ranges.latency[0] - 0.01 && m.latency <= scenario.ranges.latency[1] + 0.01)
        assert.ok(m.packetLoss >= scenario.ranges.packetLoss[0] - 0.01 && m.packetLoss <= scenario.ranges.packetLoss[1] + 0.01)
        assert.ok(m.bandwidthUsage >= scenario.ranges.bandwidthUsage[0] - 0.01 && m.bandwidthUsage <= scenario.ranges.bandwidthUsage[1] + 0.01)
      }
    }
  })

  it('starts, reflects active scenario, rejects invalid ids, and resets cleanly', () => {
    const manager = new NetworkScenarioManager()
    assert.equal(manager.getState().active, false)
    assert.equal(manager.getState().mode, 'default')

    const started = manager.startScenario('latency_spike')
    assert.equal(started.active, true)
    assert.equal(started.mode, 'scenario')
    assert.equal(started.scenario.id, 'latency_spike')
    assert.ok(started.startedAt)

    const metric = manager.generateCurrentMetric()
    assert.ok(metric.latency >= 55)
    assert.equal(metric.networkStatus, 'Critical')

    assert.throws(
      () => manager.startScenario('unknown_scenario'),
      (err) => err.statusCode === 400
    )
    assert.throws(
      () => manager.startScenario('__proto__'),
      (err) => err.statusCode === 400
    )

    const reset = manager.resetScenario()
    assert.equal(reset.active, false)
    assert.equal(reset.mode, 'default')
    assert.equal(reset.scenario, null)
    assert.equal(reset.startedAt, null)
  })
})
