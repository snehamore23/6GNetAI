/**
 * Logs each incoming HTTP request with method, path, status code, and duration.
 */
export function requestLogger(req, res, next) {
  const start = Date.now()

  res.on('finish', () => {
    const duration = Date.now() - start
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`)
  })

  next()
}
