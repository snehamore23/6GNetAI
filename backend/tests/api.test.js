import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import http from 'node:http'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKEND_ENTRY = path.resolve(__dirname, '../server.js')
const ORIGIN = 'http://localhost:5173'
const JSON_HEADERS = {
  Origin: ORIGIN,
  'Content-Type': 'application/json',
  Accept: 'application/json',
}

const VALID_INPUT = {
  download_speed: 750,
  upload_speed: 350,
  latency: 15,
  packet_loss: 0.5,
  bandwidth_usage: 70,
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error(`Timed out waiting for ${url}`)
}

async function reserveFreePort() {
  const srv = http.createServer()
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve))
  const { port } = srv.address()
  await new Promise((resolve) => srv.close(resolve))
  return port
}

describe('Backend REST API Integration Tests', () => {
  let stubServer
  let stubMode = 'ok'
  let stubAnomalyCalls = 0
  let backendProc
  let baseUrl

  before(async () => {
    stubServer = http.createServer((req, res) => {
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        if (stubMode === 'timeout') {
          setTimeout(() => {
            if (!res.writableEnded) {
              res.writeHead(200, { 'Content-Type': 'application/json' })
              res.end(JSON.stringify({ success: true }))
            }
          }, 1200)
          return
        }
        if (stubMode === 'bad_shape') {
          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ bad: true }))
          return
        }
        if (stubMode === 'down_503') {
          res.writeHead(503, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ detail: 'Model not loaded' }))
          return
        }

        const payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
        if (req.url === '/api/predict') {
          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(
            JSON.stringify({
              success: true,
              prediction: {
                network_status: 'Normal',
                confidence: 94.93,
                probabilities: { Critical: 0, Normal: 94.93, Optimal: 4.3, Warning: 0.77 },
              },
              input: payload,
            })
          )
          return
        }

        if (req.url === '/api/anomaly-detection') {
          stubAnomalyCalls += 1
          const isAnomaly = payload.latency >= 35 || payload.packet_loss >= 3 || payload.bandwidth_usage >= 90
          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(
            JSON.stringify({
              success: true,
              anomaly_detected: isAnomaly,
              anomaly_score: isAnomaly ? 0.22 : -0.12,
              classification: isAnomaly ? 'Anomaly' : 'Normal',
              input: payload,
              timestamp: new Date().toISOString(),
            })
          )
          return
        }

        res.writeHead(404, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ detail: 'Not found' }))
      })
    })
    await new Promise((resolve) => stubServer.listen(0, '127.0.0.1', resolve))
    const stubUrl = `http://127.0.0.1:${stubServer.address().port}`
    const bePort = await reserveFreePort()
    baseUrl = `http://localhost:${bePort}`

    backendProc = spawn('node', [BACKEND_ENTRY], {
      env: {
        ...process.env,
        PORT: String(bePort),
        ML_SERVICE_URL: stubUrl,
        ML_SERVICE_TIMEOUT_MS: '300',
        CLIENT_URL: ORIGIN,
        TRUST_PROXY: 'false',
        API_RATE_LIMIT_MAX: '200',
        ML_RATE_LIMIT_MAX: '100',
        ANOMALY_CACHE_TTL_MS: '30000',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    await waitForServer(`${baseUrl}/api/health`)
  })

  after(() => {
    backendProc?.kill('SIGTERM')
    stubServer?.close()
  })

  it('serves GET /api/health with security headers and CORS', async () => {
    const res = await fetch(`${baseUrl}/api/health`, { headers: { Origin: ORIGIN } })
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN)
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(res.headers.get('x-frame-options'), 'DENY')
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-site')
    assert.equal(res.headers.get('x-powered-by'), null)
    const body = await res.json()
    assert.equal(body.status, 'ok')
  })

  it('serves network metrics, bandwidth, latency, and devices APIs', async () => {
    const m = await (await fetch(`${baseUrl}/api/network/metrics`)).json()
    assert.equal(m.success, true)
    assert.ok(['Optimal', 'Normal', 'Warning', 'Critical'].includes(m.data.networkStatus))

    const bw = await (await fetch(`${baseUrl}/api/network/bandwidth`)).json()
    assert.equal(bw.success, true)
    assert.deepEqual(Object.keys(bw.data).sort(), [
      'bandwidthUsage',
      'downloadSpeed',
      'networkStatus',
      'timestamp',
      'uploadSpeed',
    ])

    const lat = await (await fetch(`${baseUrl}/api/network/latency`)).json()
    assert.equal(lat.success, true)
    assert.deepEqual(Object.keys(lat.data).sort(), [
      'latency',
      'networkStatus',
      'packetLoss',
      'timestamp',
    ])

    const dev = await (await fetch(`${baseUrl}/api/network/devices`)).json()
    assert.equal(dev.success, true)
    assert.equal(dev.data.onlineDevices + dev.data.offlineDevices, dev.data.totalDevices)
    assert.equal(dev.data.devices.length, dev.data.totalDevices)
  })

  it('validates and sanitizes POST /api/ml/predict', async () => {
    stubMode = 'ok'
    const okRes = await fetch(`${baseUrl}/api/ml/predict`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...VALID_INPUT, extra_ignored: 'drop-me' }),
    })
    assert.equal(okRes.status, 200)
    const okBody = await okRes.json()
    assert.equal(okBody.prediction.network_status, 'Normal')
    assert.equal(okBody.input.extra_ignored, undefined)

    const badRes = await fetch(`${baseUrl}/api/ml/predict`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...VALID_INPUT, latency: 0 }),
    })
    assert.equal(badRes.status, 422)
    assert.equal((await badRes.json()).stack, undefined)

    const protoRes = await fetch(`${baseUrl}/api/ml/predict`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: '{"download_speed":750,"upload_speed":350,"latency":15,"packet_loss":0.5,"bandwidth_usage":70,"__proto__":{"bad":true}}',
    })
    assert.equal(protoRes.status, 422)
  })

  it('reuses cached anomaly detection across anomaly, health, and insights endpoints', async () => {
    stubMode = 'ok'
    stubAnomalyCalls = 0
    const mRes = await (await fetch(`${baseUrl}/api/network/metrics`)).json()
    const payload = {
      download_speed: mRes.data.downloadSpeed,
      upload_speed: mRes.data.uploadSpeed,
      latency: mRes.data.latency,
      packet_loss: mRes.data.packetLoss,
      bandwidth_usage: mRes.data.bandwidthUsage,
    }

    const [aRes, hRes, iRes] = await Promise.all([
      fetch(`${baseUrl}/api/ml/anomaly-detection`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
      }).then((r) => r.json()),
      fetch(`${baseUrl}/api/network/health`).then((r) => r.json()),
      fetch(`${baseUrl}/api/network/insights`).then((r) => r.json()),
    ])

    assert.equal(stubAnomalyCalls, 1)
    assert.equal(aRes.success, true)
    assert.equal(hRes.data.anomalyDetected, aRes.anomaly_detected)
    assert.equal(iRes.data.anomalyInsights.anomalyDetected, aRes.anomaly_detected)
    assert.equal(iRes.data.analysisType, 'rule-based')

    const hist = await (await fetch(`${baseUrl}/api/ml/anomaly-history`)).json()
    assert.equal(hist.success, true)
    assert.equal(hist.pagination.total, 1)
    const stats = await (await fetch(`${baseUrl}/api/ml/anomaly-stats`)).json()
    assert.equal(stats.data.totalDetections, 1)
  })

  it('handles malformed JSON (400), oversized body (413), and unknown route (404)', async () => {
    const badJson = await fetch(`${baseUrl}/api/ml/predict`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: '{invalid',
    })
    assert.equal(badJson.status, 400)
    assert.equal((await badJson.json()).stack, undefined)

    const tooBig = await fetch(`${baseUrl}/api/ml/predict`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...VALID_INPUT, pad: 'x'.repeat(20 * 1024) }),
    })
    assert.equal(tooBig.status, 413)

    const nf = await fetch(`${baseUrl}/api/does-not-exist`)
    assert.equal(nf.status, 404)
    const nfBody = await nf.json()
    assert.equal(nfBody.success, false)
    assert.equal(nfBody.stack, undefined)
  })

  it('maps upstream ML timeout (504), invalid response (502), and unavailable (503)', async () => {
    stubMode = 'timeout'
    const tRes = await fetch(`${baseUrl}/api/ml/predict`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(VALID_INPUT),
    })
    assert.equal(tRes.status, 504)

    stubMode = 'bad_shape'
    const bRes = await fetch(`${baseUrl}/api/ml/predict`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(VALID_INPUT),
    })
    assert.equal(bRes.status, 502)

    stubMode = 'down_503'
    const uRes = await fetch(`${baseUrl}/api/ml/predict`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(VALID_INPUT),
    })
    assert.equal(uRes.status, 503)

    // Network health degrades gracefully to anomalyDetected=null when ML is unavailable
    const hRes = await fetch(`${baseUrl}/api/network/health`)
    assert.equal(hRes.status, 200)
    const hBody = await hRes.json()
    assert.ok(hBody.data.healthScore >= 0 && hBody.data.healthScore <= 100)
    stubMode = 'ok'
  })

  it('enforces rate limiting and ignores spoofed X-Forwarded-For when TRUST_PROXY=false', async () => {
    const rlPort = await reserveFreePort()
    const rlUrl = `http://localhost:${rlPort}`
    const rlProc = spawn('node', [BACKEND_ENTRY], {
      env: {
        ...process.env,
        PORT: String(rlPort),
        TRUST_PROXY: 'false',
        API_RATE_LIMIT_MAX: '3',
        API_RATE_LIMIT_WINDOW_MS: '60000',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    try {
      await waitForServer(`${rlUrl}/api/health`) // request #1
      const r2 = await fetch(`${rlUrl}/api/health`, { headers: { 'X-Forwarded-For': '1.1.1.1' } })
      assert.equal(r2.status, 200)
      const r3 = await fetch(`${rlUrl}/api/health`, { headers: { 'X-Forwarded-For': '2.2.2.2' } })
      assert.equal(r3.status, 200)
      const r4 = await fetch(`${rlUrl}/api/health`, { headers: { 'X-Forwarded-For': '3.3.3.3' } })
      assert.equal(r4.status, 429)
      assert.ok(r4.headers.get('retry-after'))
    } finally {
      rlProc.kill('SIGTERM')
    }
  })

  it('supports starting, polling, validating, and resetting network scenarios', async () => {
    stubMode = 'ok'
    const initial = await (await fetch(`${baseUrl}/api/network/scenario`)).json()
    assert.equal(initial.success, true)
    assert.equal(initial.data.active, false)
    assert.equal(initial.data.scenarios.length, 5)

    // Reject missing, unknown, and forbidden keys
    const missing = await fetch(`${baseUrl}/api/network/scenario/start`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({}),
    })
    assert.equal(missing.status, 400)

    const invalid = await fetch(`${baseUrl}/api/network/scenario/start`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ scenario: 'invalid_mode' }),
    })
    assert.equal(invalid.status, 400)

    const proto = await fetch(`${baseUrl}/api/network/scenario/start`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: '{"scenario":"normal","__proto__":{"pollute":true}}',
    })
    assert.equal(proto.status, 400)

    // Start Latency Spike and verify GET /api/network/metrics reflects it
    const startLatRes = await fetch(`${baseUrl}/api/network/scenario/start`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ scenario: 'latency_spike' }),
    })
    assert.equal(startLatRes.status, 200)
    const startLat = await startLatRes.json()
    assert.equal(startLat.data.active, true)
    assert.equal(startLat.data.scenario.id, 'latency_spike')
    assert.ok(startLat.data.metric.latency >= 55)

    const polledLat = await (await fetch(`${baseUrl}/api/network/metrics`)).json()
    assert.ok(polledLat.data.latency >= 55)

    // Verify existing ML prediction & anomaly detection accept scenario metrics
    const anomalyRes = await fetch(`${baseUrl}/api/ml/anomaly-detection`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        download_speed: polledLat.data.downloadSpeed,
        upload_speed: polledLat.data.uploadSpeed,
        latency: polledLat.data.latency,
        packet_loss: polledLat.data.packetLoss,
        bandwidth_usage: polledLat.data.bandwidthUsage,
      }),
    })
    assert.equal(anomalyRes.status, 200)
    assert.equal((await anomalyRes.json()).anomaly_detected, true)

    // Start Packet Loss scenario
    const startLoss = await (
      await fetch(`${baseUrl}/api/network/scenario/start`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({ scenario: 'packet_loss' }),
      })
    ).json()
    assert.equal(startLoss.data.scenario.id, 'packet_loss')
    assert.ok(startLoss.data.metric.packetLoss >= 4.5)

    // Reset back to default mode with a Normal metric
    const resetRes = await fetch(`${baseUrl}/api/network/scenario/reset`, {
      method: 'POST',
      headers: JSON_HEADERS,
    })
    assert.equal(resetRes.status, 200)
    const resetBody = await resetRes.json()
    assert.equal(resetBody.data.active, false)
    assert.equal(resetBody.data.mode, 'default')
    assert.equal(resetBody.data.scenario, null)
    assert.equal(resetBody.data.metric.networkStatus, 'Normal')
  })
})
