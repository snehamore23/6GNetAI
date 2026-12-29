/**
 * Shared HTTP / fetch helpers for communicating with downstream services
 * (such as the Python FastAPI ML service).
 */

const CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ETIMEDOUT',
])

/**
 * Checks whether an error thrown by fetch represents a network/connection failure.
 */
export function isConnectionError(error) {
  if (error instanceof TypeError) {
    return true
  }

  const code = error?.cause?.code || error?.code
  return CONNECTION_ERROR_CODES.has(code)
}

/**
 * Safely parses a JSON response body, returning null if the body is not valid JSON.
 */
export async function parseJsonSafely(response) {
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
