import { ANOMALY_CLASSIFICATIONS } from '../models/anomalyHistoryModel.js'
import { anomalyHistoryRepository } from '../repositories/anomalyHistoryRepository.js'
import {
  DEFAULT_HISTORY_LIMIT,
  MAX_HISTORY_LIMIT,
  parseDateParam,
  parsePositiveIntParam,
  validateDateRange,
} from '../utils/queryParams.js'

/**
 * GET /api/ml/anomaly-history
 * Returns paginated, filterable anomaly detection history.
 * Note: currently backed by a temporary in-memory store (resets on restart).
 */
export async function getAnomalyHistory(req, res, next) {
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

    let classification = null
    if (req.query.classification !== undefined && req.query.classification !== '') {
      if (
        typeof req.query.classification !== 'string' ||
        !ANOMALY_CLASSIFICATIONS.includes(req.query.classification)
      ) {
        errors.push(`classification must be one of: ${ANOMALY_CLASSIFICATIONS.join(', ')}.`)
      } else {
        classification = req.query.classification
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

    const result = await anomalyHistoryRepository.getHistory({
      page: pageResult.value,
      limit: limitResult.value,
      classification,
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
        message: 'Anomaly history storage is currently unavailable.',
      })
    }
    return next(error)
  }
}

/**
 * GET /api/ml/anomaly-stats
 * Returns summary counts and percentages for stored anomaly detections.
 */
export async function getAnomalyStats(req, res, next) {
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

    const stats = await anomalyHistoryRepository.getStats({
      startDate: startResult.value,
      endDate: endResult.value,
    })

    return res.status(200).json({
      success: true,
      data: stats,
      storage: 'in-memory',
      temporary: true,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    if (error?.statusCode === 503) {
      return res.status(503).json({
        success: false,
        status: 'error',
        message: 'Anomaly history storage is currently unavailable.',
      })
    }
    return next(error)
  }
}
