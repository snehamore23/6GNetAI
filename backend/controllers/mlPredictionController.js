import config from '../config/env.js'

/**
 * Checks whether an error returned by fetch represents a network/connection failure.
 */
function isConnectionError(error) {
  if (error instanceof TypeError) {
    return true
  }

  const code = error?.cause?.code || error?.code
  return [
    'ECONNREFUSED',
    'ENOTFOUND',
    'ECONNRESET',
    'EHOSTUNREACH',
    'ETIMEDOUT',
  ].includes(code)
}

/**
 * Safely parses a JSON response body, returning null if the body is not valid JSON.
 */
async function parseJsonSafely(response) {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    return null
  }

  try {
    return await response.json()
  } catch {
    return null
  }
}

/**
 * ML prediction controller.
 * Forwards network metrics to the Python FastAPI ML service (POST /api/predict)
 * and returns a clean JSON response without exposing internal service details.
 */
export async function predictNetworkStatus(req, res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(422).json({
      success: false,
      message: 'Request body must be a JSON object containing network metrics.',
    })
  }

  const targetUrl = `${config.mlServiceUrl}/api/predict`
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, config.mlServiceTimeoutMs)

  let response
  try {
    response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(req.body),
      signal: controller.signal,
    })
  } catch (error) {
    if (timedOut || error?.name === 'AbortError') {
      return res.status(504).json({
        success: false,
        message: 'ML prediction service timed out.',
      })
    }

    if (isConnectionError(error)) {
      return res.status(503).json({
        success: false,
        message: 'ML prediction service is unavailable.',
      })
    }

    return next(error)
  } finally {
    clearTimeout(timeoutId)
  }

  try {
    const data = await parseJsonSafely(response)

    if (response.status === 422) {
      return res.status(422).json({
        success: false,
        message: 'Invalid network metrics input.',
        details: data?.detail ?? null,
      })
    }

    if (response.status === 503) {
      return res.status(503).json({
        success: false,
        message: 'ML prediction service is unavailable.',
      })
    }

    if (!response.ok) {
      return res.status(502).json({
        success: false,
        message: 'Received an unexpected response from the ML prediction service.',
      })
    }

    if (!data || data.success !== true || typeof data.prediction !== 'object' || data.prediction === null) {
      return res.status(502).json({
        success: false,
        message: 'Received an invalid response from the ML prediction service.',
      })
    }

    return res.status(200).json(data)
  } catch (error) {
    return next(error)
  }
}
