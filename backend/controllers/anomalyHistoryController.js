import { ANOMALY_CLASSIFICATIONS } from '../models/anomalyHistoryModel.js'
import { anomalyHistoryRepository } from '../repositories/anomalyHistoryRepository.js'

const MAX_LIMIT = 100
const DEFAULT_LIMIT = 10

function parseDateParam(rawValue, label, { endOfDay = false } = {}) {
  if (rawValue === undefined || rawValue === '') {
    return { value: null, error: null }
  }
  if (typeof rawValue !== 'string') {
    return { value: null, error: `${label} must be a valid date string.` }
  }

  // Treat date-only YYYY-MM-DD endDate as inclusive through the end of that UTC day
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
 * GET /api/ml/anomaly-history
 * Returns paginated, filterable anomaly detection history.
 * Note: currently backed by a temporary in-memory store (resets on restart).
 */
export async function getAnomalyHistory(req, res, next) {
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
