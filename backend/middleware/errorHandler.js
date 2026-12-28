/**
 * Handles requests to routes that do not exist (404).
 */
export function notFound(req, res) {
  res.status(404).json({
    success: false,
    status: 'error',
    message: `Route not found: ${req.method} ${req.path}`,
  })
}

/**
 * Centralized error handler for unexpected and body-parsing errors.
 * Never exposes stack traces or internal service URLs to clients.
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  // Handle oversized request bodies from express.json({ limit })
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({
      success: false,
      status: 'error',
      message: 'Request payload is too large.',
    })
  }

  // Handle malformed JSON bodies without leaking parser internals
  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err?.status === 400)) {
    return res.status(400).json({
      success: false,
      status: 'error',
      message: 'Malformed JSON request body.',
    })
  }

  const rawStatus = Number(err?.statusCode || err?.status)
  const statusCode =
    Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
      ? rawStatus
      : 500

  // Log full error details server-side only
  console.error(`[ERROR] ${req.method} ${req.path} -> ${statusCode}:`, err?.message || err)

  const message =
    statusCode >= 500
      ? 'Internal server error.'
      : 'Request could not be processed.'

  return res.status(statusCode).json({
    success: false,
    status: 'error',
    message,
  })
}
