import config from '../config/env.js'

/**
 * Handles requests to routes that do not exist (404).
 */
export function notFound(req, res) {
  res.status(404).json({
    status: 'error',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

/**
 * Centralized error handler for unexpected server errors.
 * Express recognizes this as an error middleware because it has 4 parameters.
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  const statusCode = err.statusCode || err.status || 500
  const response = {
    status: 'error',
    message: err.message || 'Internal Server Error',
  }

  // Only expose stack traces during local development
  if (config.nodeEnv === 'development' && err.stack) {
    response.stack = err.stack
  }

  res.status(statusCode).json(response)
}
