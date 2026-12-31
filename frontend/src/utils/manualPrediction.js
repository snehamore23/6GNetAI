/**
 * Field definitions and validation helpers for Manual Network Prediction.
 * Rules match backend/middleware/validatePredictionInput.js and
 * ml-service/app/schemas/prediction.py.
 */

export const MANUAL_METRIC_FIELDS = Object.freeze([
  {
    key: 'download_speed',
    label: 'Download Speed (Mbps)',
    unit: 'Mbps',
    placeholder: 'e.g. 200',
    min: 0,
    strictMin: false,
    max: null,
    step: 'any',
  },
  {
    key: 'upload_speed',
    label: 'Upload Speed (Mbps)',
    unit: 'Mbps',
    placeholder: 'e.g. 50',
    min: 0,
    strictMin: false,
    max: null,
    step: 'any',
  },
  {
    key: 'latency',
    label: 'Latency (ms)',
    unit: 'ms',
    placeholder: 'e.g. 120',
    min: 0,
    strictMin: true,
    max: null,
    step: 'any',
  },
  {
    key: 'packet_loss',
    label: 'Packet Loss (%)',
    unit: '%',
    placeholder: 'e.g. 5',
    min: 0,
    strictMin: false,
    max: 100,
    step: 'any',
  },
  {
    key: 'bandwidth_usage',
    label: 'Bandwidth Usage (%)',
    unit: '%',
    placeholder: 'e.g. 95',
    min: 0,
    strictMin: false,
    max: 100,
    step: 'any',
  },
])

export const EMPTY_MANUAL_VALUES = Object.freeze({
  download_speed: '',
  upload_speed: '',
  latency: '',
  packet_loss: '',
  bandwidth_usage: '',
})

/**
 * Validates raw string/number form values and produces the exact snake_case
 * numeric payload expected by POST /api/ml/predict.
 */
export function validateManualMetrics(rawValues = {}) {
  const errors = {}
  const payload = {}

  for (const field of MANUAL_METRIC_FIELDS) {
    const raw = rawValues[field.key]
    const trimmed = typeof raw === 'string' ? raw.trim() : raw

    if (trimmed === undefined || trimmed === null || trimmed === '') {
      errors[field.key] = `${field.label} is required.`
      continue
    }

    if (typeof trimmed === 'boolean') {
      errors[field.key] = `${field.label} must be a valid number.`
      continue
    }

    const num = typeof trimmed === 'number' ? trimmed : Number(trimmed)
    if (!Number.isFinite(num)) {
      errors[field.key] = `${field.label} must be a finite number.`
      continue
    }

    if (field.strictMin ? num <= field.min : num < field.min) {
      errors[field.key] = field.strictMin
        ? `${field.label} must be greater than ${field.min}.`
        : `${field.label} must be ${field.min} or greater.`
      continue
    }

    if (field.max !== null && num > field.max) {
      errors[field.key] = `${field.label} must be between ${field.min} and ${field.max}.`
      continue
    }

    payload[field.key] = num
  }

  const valid = Object.keys(errors).length === 0
  return {
    valid,
    errors,
    payload: valid ? payload : null,
  }
}
