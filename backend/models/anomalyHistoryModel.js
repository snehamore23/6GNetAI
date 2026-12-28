/**
 * Anomaly History Record Model for 6GNetAI.
 *
 * Defines validation, normalization, and metric fingerprinting for persisted
 * Isolation Forest anomaly detection results. Kept database-agnostic so it
 * maps cleanly to a MongoDB/Mongoose schema in a future phase.
 */

export const ANOMALY_CLASSIFICATIONS = Object.freeze(['Normal', 'Anomaly'])

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value)

const parseIsoTimestamp = (value) => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString()
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
  }
  return null
}

/**
 * Generates a deterministic fingerprint from the five input network metrics
 * to prevent storing duplicate records for identical metric readings.
 */
export function buildMetricFingerprint(metrics) {
  return [
    metrics.download_speed,
    metrics.upload_speed,
    metrics.latency,
    metrics.packet_loss,
    metrics.bandwidth_usage,
  ].join('|')
}

/**
 * Validates an anomaly detection result before storing it in history.
 * Returns { isValid: boolean, errors: string[] }.
 */
export function validateAnomalyHistoryRecord(input) {
  const errors = []

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { isValid: false, errors: ['Anomaly history record must be a plain object.'] }
  }

  if (typeof input.anomaly_detected !== 'boolean') {
    errors.push('anomaly_detected must be a boolean.')
  }

  if (!isFiniteNumber(input.anomaly_score)) {
    errors.push('anomaly_score must be a finite number.')
  }

  if (!ANOMALY_CLASSIFICATIONS.includes(input.classification)) {
    errors.push(`classification must be one of: ${ANOMALY_CLASSIFICATIONS.join(', ')}.`)
  } else if (typeof input.anomaly_detected === 'boolean') {
    const expectedClass = input.anomaly_detected ? 'Anomaly' : 'Normal'
    if (input.classification !== expectedClass) {
      errors.push('classification must match anomaly_detected.')
    }
  }

  for (const field of ['download_speed', 'upload_speed']) {
    if (!isFiniteNumber(input[field]) || input[field] < 0) {
      errors.push(`${field} must be a finite number >= 0.`)
    }
  }

  if (!isFiniteNumber(input.latency) || input.latency <= 0) {
    errors.push('latency must be a finite number > 0.')
  }

  for (const field of ['packet_loss', 'bandwidth_usage']) {
    if (!isFiniteNumber(input[field]) || input[field] < 0 || input[field] > 100) {
      errors.push(`${field} must be a finite number between 0 and 100.`)
    }
  }

  if (input.timestamp !== undefined && parseIsoTimestamp(input.timestamp) === null) {
    errors.push('timestamp must be a valid ISO date string or Date object.')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Builds a clean, normalized anomaly history record ready for storage.
 */
export function createAnomalyHistoryRecord(input) {
  const validation = validateAnomalyHistoryRecord(input)
  if (!validation.isValid) {
    throw new Error(`Invalid anomaly history record: ${validation.errors.join(' ')}`)
  }

  const timestamp =
    input.timestamp !== undefined
      ? parseIsoTimestamp(input.timestamp)
      : new Date().toISOString()

  return {
    anomaly_detected: input.anomaly_detected,
    anomaly_score: Number(input.anomaly_score.toFixed(4)),
    classification: input.classification,
    download_speed: input.download_speed,
    upload_speed: input.upload_speed,
    latency: input.latency,
    packet_loss: input.packet_loss,
    bandwidth_usage: input.bandwidth_usage,
    timestamp,
    fingerprint: buildMetricFingerprint(input),
  }
}
