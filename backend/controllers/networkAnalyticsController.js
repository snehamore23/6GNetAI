import { NETWORK_STATUSES } from '../models/networkMetricModel.js'
import { networkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'

const DEFAULT_LIMIT = 10
const MAX_LIMIT = 100

function parseDateParam(rawValue, label, { endOfDay = false } = {}) {
  if (rawValue === undefined || rawValue === '') {
    return { value: null, error: null }
  }
  if (typeof rawValue !== 'string') {
    return { value: null, error: `${label} must be a valid date string.` }
  }

  const normalized =
    /^\d{4}-\d{2}-\d{2}$/.test(rawValue) && endOfDay
      ? `${rawValue}T23:59:59.999Z`
      : rawValue

  const parsed = new Date(normalized)
  if (Number.isNaN(parsed.getTime())) {
    return { value: null, error: `${label} must be a valid ISO date string.` }
  }

  return { value: parsed.toISOString(), error: null }
}

function parsePositiveIntParam(rawValue, fallback, label, max = Number.MAX_SAFE_INTEGER) {
  if (rawValue === undefined || rawValue === '') {
    return { value: fallback, error: null }
  }
  if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue)) {
    return { value: null, error: `${label} must be a positive integer.` }
  }
  const num = Number.parseInt(rawValue, 10)
  if (num < 1 || num > max) {
    return { value: null, error: `${label} must be between 1 and ${max}.` }
  }
  return { value: num, error: null }
}

/**
 * GET /api/network/history
 * Returns paginated historical network metrics with optional status/date filters.
 * Note: temporary in-memory store (resets when the backend restarts).
 */
export async function getNetworkHistory(req, res, next) {
  try {
    const pageResult = parsePositiveIntParam(req.query.page, 1, 'page')
    const limitResult = parsePositiveIntParam(req.query.limit, DEFAULT_LIMIT, 'limit', MAX_LIMIT)
    const startResult = parseDateParam(req.query.startDate, 'startDate')
    const endResult = parseDateParam(req.query.endDate, 'endDate', { endOfDay: true })

    const errors = [
      pageResult.error,
      limitResult.error,
      startResult.error,
      endResult.error,
    ].filter(Boolean)

    let status = null
    if (req.query.status !== undefined && req.query.status !== '') {
      if (typeof req.query.status !== 'string' || !NETWORK_STATUSES.includes(req.query.status)) {
        errors.push(`status must be one of: ${NETWORK_STATUSES.join(', ')}.`)
      } else {
        status = req.query.status
      }
    }

    if (
      startResult.value &&
      endResult.value &&
      Date.parse(startResult.value) > Date.parse(endResult.value)
    ) {
      errors.push('startDate must not be after endDate.')
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        status: 'error',
        message: 'Invalid query parameters.',
        errors,
      })
    }

    const result = await networkMetricsHistoryRepository.getHistory({
      page: pageResult.value,
      limit: limitResult.value,
      status,
      startDate: startResult.value,
      endDate: endResult.value,
    })

    return res.status(200).json({
      success: true,
      data: result.records,
      pagination: result.pagination,
      storage: 'in-memory',
      temporary: true,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    if (error?.statusCode === 503) {
      return res.status(503).json({
        success: false,
        status: 'error',
        message: 'Network metrics history storage is currently unavailable.',
      })
    }
    return next(error)
  }
}

/**
 * GET /api/network/analytics
 * Returns average performance metrics and network status distribution.
 */
export async function getNetworkAnalytics(req, res, next) {
  try {
    const startResult = parseDateParam(req.query.startDate, 'startDate')
    const endResult = parseDateParam(req.query.endDate, 'endDate', { endOfDay: true })
    const errors = [startResult.error, endResult.error].filter(Boolean)

    if (
      startResult.value &&
      endResult.value &&
      Date.parse(startResult.value) > Date.parse(endResult.value)
    ) {
      errors.push('startDate must not be after endDate.')
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        status: 'error',
        message: 'Invalid query parameters.',
        errors,
      })
    }

    const analytics = await networkMetricsHistoryRepository.getAnalytics({
      startDate: startResult.value,
      endDate: endResult.value,
    })

    return res.status(200).json({
      success: true,
      data: analytics,
      storage: 'in-memory',
      temporary: true,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    if (error?.statusCode === 503) {
      return res.status(503).json({
        success: false,
        status: 'error',
        message: 'Network metrics history storage is currently unavailable.',
      })
    }
    return next(error)
  }
}
