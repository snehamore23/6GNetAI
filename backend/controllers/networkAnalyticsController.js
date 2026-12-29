import { NETWORK_STATUSES } from '../models/networkMetricModel.js'
import { networkMetricsHistoryRepository } from '../repositories/networkMetricsHistoryRepository.js'
import {
  DEFAULT_HISTORY_LIMIT,
  MAX_HISTORY_LIMIT,
  parseDateParam,
  parsePositiveIntParam,
  validateDateRange,
} from '../utils/queryParams.js'

/**
 * GET /api/network/history
 * Returns paginated historical network metrics with optional status/date filters.
 * Note: temporary in-memory store (resets when the backend restarts).
 */
export async function getNetworkHistory(req, res, next) {
  try {
    const pageResult = parsePositiveIntParam(req.query.page, 1, 'page')
    const limitResult = parsePositiveIntParam(req.query.limit, DEFAULT_HISTORY_LIMIT, 'limit', MAX_HISTORY_LIMIT)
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

    const dateRangeError = validateDateRange(startResult.value, endResult.value)
    if (dateRangeError) {
      errors.push(dateRangeError)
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

    const dateRangeError = validateDateRange(startResult.value, endResult.value)
    if (dateRangeError) {
      errors.push(dateRangeError)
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
