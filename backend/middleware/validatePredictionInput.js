const NUMERIC_RULES = [
  { field: 'download_speed', min: 0, strictMin: false, max: null },
  { field: 'upload_speed', min: 0, strictMin: false, max: null },
  { field: 'latency', min: 0, strictMin: true, max: null },
  { field: 'packet_loss', min: 0, strictMin: false, max: 100 },
  { field: 'bandwidth_usage', min: 0, strictMin: false, max: 100 },
]

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * Validates and sanitizes the request body for POST /api/ml/predict.
 * Builds a clean object containing ONLY the five allow-listed numeric fields.
 */
export function validatePredictionInput(req, res, next) {
  const body = req.body

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(422).json({
      success: false,
      status: 'error',
      message: 'Request body must be a JSON object containing network metrics.',
    })
  }

  // Reject dangerous prototype-pollution keys if explicitly present
  for (const key of Object.keys(body)) {
    if (FORBIDDEN_KEYS.has(key)) {
      return res.status(422).json({
        success: false,
        status: 'error',
        message: 'Invalid network metrics input.',
      })
    }
  }

  const errors = []
  const sanitized = {}

  for (const { field, min, strictMin, max } of NUMERIC_RULES) {
    if (!Object.hasOwn(body, field) || body[field] === undefined || body[field] === null) {
      errors.push(`${field} is required.`)
      continue
    }

    const value = body[field]

    if (typeof value !== 'number' || !Number.isFinite(value)) {
      errors.push(`${field} must be a finite number.`)
      continue
    }

    if (strictMin ? value <= min : value < min) {
      errors.push(`${field} must be ${strictMin ? 'greater than' : 'at least'} ${min}.`)
      continue
    }

    if (max !== null && value > max) {
      errors.push(`${field} must be between ${min} and ${max}.`)
      continue
    }

    sanitized[field] = value
  }

  if (errors.length > 0) {
    return res.status(422).json({
      success: false,
      status: 'error',
      message: 'Invalid network metrics input.',
      errors,
    })
  }

  // Replace req.body with the clean, strictly allow-listed payload
  req.body = sanitized
  return next()
}
