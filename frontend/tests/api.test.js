import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import {
  API_BASE_URL,
  apiRequest,
  getAnomalyDetection,
  getAnomalyHistory,
  getAnomalyStats,
  getBackendHealth,
  getBandwidthMetrics,
  getConnectedDevices,
  getLatencyMetrics,
  getMLPrediction,
  getNetworkAnalytics,
  getNetworkHealth,
  getNetworkHistory,
  getNetworkInsights,
  getNetworkMetrics,
  getScenarioStatus,
  resetScenario,
  startScenario,
} from '../src/services/api.js'

const originalFetch = globalThis.fetch

function mockJsonFetch(responseData, { status = 200, statusText = 'OK', contentType = 'application/json' } = {}) {
  const calls = []
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, options })
    return {
      ok: status >= 200 && status < 300,
      status,
      statusText,
      headers: new Headers({ 'content-type': contentType }),
      json: async () => responseData,
    }
  }
  return calls
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('Frontend API Service', () => {
  it('calls all GET endpoints cleanly and serializes query params without empty keys', async () => {
    const calls = mockJsonFetch({ success: true })

    await getBackendHealth()
    await getNetworkMetrics()
    await getBandwidthMetrics()
    await getLatencyMetrics()
    await getConnectedDevices()
    await getNetworkHealth()
    await getNetworkInsights()
    await getAnomalyHistory({ page: 2, limit: 8, classification: 'Anomaly', startDate: '' })
    await getAnomalyStats({ startDate: '2026-12-01', endDate: '' })
    await getNetworkHistory({ page: 1, limit: 10, status: 'Optimal' })
    await getNetworkAnalytics({ startDate: '2026-12-01', endDate: '2026-12-29' })

    const urls = calls.map((c) => c.url)
    assert.deepEqual(urls, [
      `${API_BASE_URL}/health`,
      `${API_BASE_URL}/network/metrics`,
      `${API_BASE_URL}/network/bandwidth`,
      `${API_BASE_URL}/network/latency`,
      `${API_BASE_URL}/network/devices`,
      `${API_BASE_URL}/network/health`,
      `${API_BASE_URL}/network/insights`,
      `${API_BASE_URL}/ml/anomaly-history?page=2&limit=8&classification=Anomaly`,
      `${API_BASE_URL}/ml/anomaly-stats?startDate=2026-12-01`,
      `${API_BASE_URL}/network/history?page=1&limit=10&status=Optimal`,
      `${API_BASE_URL}/network/analytics?startDate=2026-12-01&endDate=2026-12-29`,
    ])
  })

  it('posts exact five snake_case metrics for prediction and anomaly detection', async () => {
    const calls = mockJsonFetch({ success: true })
    const input = {
      download_speed: 750,
      upload_speed: 350,
      latency: 15,
      packet_loss: 0.5,
      bandwidth_usage: 70,
      extra_field_ignored: true,
    }

    await getMLPrediction(input)
    await getAnomalyDetection(input)

    assert.equal(calls.length, 2)
    assert.equal(calls[0].url, `${API_BASE_URL}/ml/predict`)
    assert.equal(calls[0].options.method, 'POST')
    assert.equal(calls[0].options.headers['Content-Type'], 'application/json')
    assert.deepEqual(JSON.parse(calls[0].options.body), {
      download_speed: 750,
      upload_speed: 350,
      latency: 15,
      packet_loss: 0.5,
      bandwidth_usage: 70,
    })

    assert.equal(calls[1].url, `${API_BASE_URL}/ml/anomaly-detection`)
    assert.equal(calls[1].options.method, 'POST')
    assert.deepEqual(JSON.parse(calls[1].options.body), {
      download_speed: 750,
      upload_speed: 350,
      latency: 15,
      packet_loss: 0.5,
      bandwidth_usage: 70,
    })
  })

  it('propagates HTTP error status and backend message cleanly', async () => {
    mockJsonFetch(
      { success: false, message: 'ML prediction service is unavailable.' },
      { status: 503, statusText: 'Service Unavailable' },
    )

    await assert.rejects(
      () => getBackendHealth(),
      (err) => err.status === 503 && err.message === 'ML prediction service is unavailable.',
    )
  })

  it('handles network failure (TypeError), timeout, and pre-aborted signal', async () => {
    globalThis.fetch = async () => {
      throw new TypeError('Failed to fetch')
    }
    await assert.rejects(
      () => apiRequest('/health'),
      /Unable to reach the backend API/,
    )

    globalThis.fetch = async (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        )
      })
    await assert.rejects(
      () => apiRequest('/health', { timeout: 30 }),
      /Request timed out/,
    )

    const controller = new AbortController()
    controller.abort()
    await assert.rejects(
      () => apiRequest('/health', { signal: controller.signal }),
      (err) => err.name === 'AbortError',
    )
  })

  it('calls scenario simulator status, start, and reset endpoints cleanly', async () => {
    const calls = mockJsonFetch({ success: true, data: {} })

    await getScenarioStatus()
    await startScenario('latency_spike')
    await resetScenario()

    assert.equal(calls.length, 3)
    assert.equal(calls[0].url, `${API_BASE_URL}/network/scenario`)
    assert.equal(calls[1].url, `${API_BASE_URL}/network/scenario/start`)
    assert.equal(calls[1].options.method, 'POST')
    assert.deepEqual(JSON.parse(calls[1].options.body), { scenario: 'latency_spike' })
    assert.equal(calls[2].url, `${API_BASE_URL}/network/scenario/reset`)
    assert.equal(calls[2].options.method, 'POST')
  })
})
