import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { API_BASE_URL, getMLPrediction } from '../src/services/api.js'
import {
  EMPTY_MANUAL_VALUES,
  validateManualMetrics,
} from '../src/utils/manualPrediction.js'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('Manual Network Prediction Validation & API Integration', () => {
  it('accepts valid metric strings and returns the exact snake_case numeric payload', () => {
    const result = validateManualMetrics({
      download_speed: '200',
      upload_speed: ' 50 ',
      latency: '120',
      packet_loss: '5',
      bandwidth_usage: '95',
    })

    assert.equal(result.valid, true)
    assert.deepEqual(result.errors, {})
    assert.deepEqual(result.payload, {
      download_speed: 200,
      upload_speed: 50,
      latency: 120,
      packet_loss: 5,
      bandwidth_usage: 95,
    })
  })

  it('accepts valid boundary and decimal values', () => {
    const result = validateManualMetrics({
      download_speed: '0',
      upload_speed: '0.5',
      latency: '0.01',
      packet_loss: '0',
      bandwidth_usage: '100',
    })

    assert.equal(result.valid, true)
    assert.deepEqual(result.payload, {
      download_speed: 0,
      upload_speed: 0.5,
      latency: 0.01,
      packet_loss: 0,
      bandwidth_usage: 100,
    })
  })

  it('rejects empty, non-numeric, and out-of-range inputs', () => {
    const emptyResult = validateManualMetrics(EMPTY_MANUAL_VALUES)
    assert.equal(emptyResult.valid, false)
    assert.equal(Object.keys(emptyResult.errors).length, 5)
    assert.equal(emptyResult.payload, null)

    const invalidResult = validateManualMetrics({
      download_speed: '-10',
      upload_speed: 'abc',
      latency: '0',
      packet_loss: '105',
      bandwidth_usage: '-1',
    })
    assert.equal(invalidResult.valid, false)
    assert.equal(Object.keys(invalidResult.errors).length, 5)

    const negLatency = validateManualMetrics({
      download_speed: '500',
      upload_speed: '200',
      latency: '-5',
      packet_loss: '1',
      bandwidth_usage: '60',
    })
    assert.equal(negLatency.valid, false)
    assert.ok(negLatency.errors.latency)

    const infValue = validateManualMetrics({
      download_speed: 'Infinity',
      upload_speed: '200',
      latency: '10',
      packet_loss: '1',
      bandwidth_usage: '60',
    })
    assert.equal(infValue.valid, false)
    assert.ok(infValue.errors.download_speed)
  })

  it('sends validated payload to POST /api/ml/predict via existing getMLPrediction', async () => {
    const calls = []
    globalThis.fetch = async (url, options = {}) => {
      calls.push({ url, options })
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({
          success: true,
          prediction: {
            network_status: 'Critical',
            confidence: 99.86,
            probabilities: {
              Optimal: 0.0,
              Normal: 0.01,
              Warning: 0.13,
              Critical: 99.86,
            },
          },
          input: {
            download_speed: 200,
            upload_speed: 50,
            latency: 120,
            packet_loss: 5,
            bandwidth_usage: 95,
          },
        }),
      }
    }

    const validation = validateManualMetrics({
      download_speed: '200',
      upload_speed: '50',
      latency: '120',
      packet_loss: '5',
      bandwidth_usage: '95',
    })
    const res = await getMLPrediction(validation.payload)

    assert.equal(calls.length, 1)
    assert.equal(calls[0].url, `${API_BASE_URL}/ml/predict`)
    assert.equal(calls[0].options.method, 'POST')
    assert.deepEqual(JSON.parse(calls[0].options.body), {
      download_speed: 200,
      upload_speed: 50,
      latency: 120,
      packet_loss: 5,
      bandwidth_usage: 95,
    })
    assert.equal(res.prediction.network_status, 'Critical')
    assert.equal(res.prediction.confidence, 99.86)
  })
})
