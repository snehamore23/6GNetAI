/**
 * Shared query parameter parsing and validation helpers for history
 * and analytics controllers.
 */

export const DEFAULT_HISTORY_LIMIT = 10
export const MAX_HISTORY_LIMIT = 100

/**
 * Parses an optional ISO date query parameter.
 * When endOfDay is true, date-only YYYY-MM-DD strings are expanded to 23:59:59.999Z.
 */
export function parseDateParam(rawValue, label, { endOfDay = false } = {}) {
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

/**
 * Parses an optional positive integer query parameter within [1, max].
 */
export function parsePositiveIntParam(
  rawValue,
  fallback,
  label,
  max = Number.MAX_SAFE_INTEGER,
) {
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
 * Returns an error message when startDate is after endDate, otherwise null.
 */
export function validateDateRange(startDate, endDate) {
  if (startDate && endDate && Date.parse(startDate) > Date.parse(endDate)) {
    return 'startDate must not be after endDate.'
  }
  return null
}
