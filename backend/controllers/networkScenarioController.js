import { networkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'
import { generateNetworkMetric } from '../services/networkDataGenerator.js'
import {
  NETWORK_SCENARIOS,
  networkScenarioManager,
} from '../services/networkScenarioService.js'

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

async function persistMetricSafely(metric) {
  try {
    await networkMetricsHistoryRepository.saveMetric(metric)
  } catch (storageError) {
    console.error('[NETWORK_HISTORY_SAVE_ERROR]', storageError?.message || storageError)
  }
}

/**
 * GET /api/network/scenario
 * Returns available scenarios and the currently active scenario state.
 */
export function getScenarioStatus(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      data: networkScenarioManager.getState(),
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/network/scenario/start
 * Activates a simulated network scenario and immediately emits/records
 * a fresh matching metric reading so the dashboard updates without delay.
 */
export async function startNetworkScenario(req, res, next) {
  try {
    const body = req.body

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        status: 'error',
        message: 'Request body must be a JSON object containing a scenario id.',
      })
    }

    for (const key of Object.keys(body)) {
      if (FORBIDDEN_KEYS.has(key)) {
        return res.status(400).json({
          success: false,
          status: 'error',
          message: 'Invalid scenario request.',
        })
      }
    }

    const rawScenario = body.scenario
    if (typeof rawScenario !== 'string' || rawScenario.trim() === '') {
      const validIds = NETWORK_SCENARIOS.map((s) => s.id).join(', ')
      return res.status(400).json({
        success: false,
        status: 'error',
        message: `scenario is required and must be one of: ${validIds}.`,
      })
    }

    const state = networkScenarioManager.startScenario(rawScenario.trim())
    const metric = networkScenarioManager.generateCurrentMetric()
    await persistMetricSafely(metric)

    return res.status(200).json({
      success: true,
      data: {
        ...state,
        metric,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    if (error?.statusCode === 400) {
      return res.status(400).json({
        success: false,
        status: 'error',
        message: error.message,
      })
    }
    return next(error)
  }
}

/**
 * POST /api/network/scenario/reset
 * Resets back to default simulated mode and emits a fresh Normal metric
 * so dashboard charts, ML prediction, and anomaly detection recover cleanly.
 */
export async function resetNetworkScenario(req, res, next) {
  try {
    const state = networkScenarioManager.resetScenario()
    const metric = generateNetworkMetric('Normal')
    await persistMetricSafely(metric)

    return res.status(200).json({
      success: true,
      data: {
        ...state,
        metric,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return next(error)
  }
}
