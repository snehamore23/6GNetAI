/**
 * Lightweight, zero-dependency fixed-window in-memory rate limiter.
 * Intended for single-instance development/demo protection against request bursts.
 */
export function createRateLimiter({
  windowMs = 60_000,
  max = 60,
  message = 'Too many requests. Please try again later.',
} = {}) {
  const hits = new Map()

  // Periodically remove expired entries so memory usage stays bounded
  const cleanupTimer = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) {
        hits.delete(key)
      }
    }
  }, windowMs)

  // Allow the Node.js process to exit cleanly even if the timer is active
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref()
  }

  return function rateLimit(req, res, next) {
    const now = Date.now()
    const clientKey = req.ip || req.socket?.remoteAddress || 'unknown'
    let entry = hits.get(clientKey)

    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs }
      hits.set(clientKey, entry)
    }

    entry.count += 1

    const remaining = Math.max(0, max - entry.count)
    const resetSeconds = Math.ceil((entry.resetAt - now) / 1000)

    res.setHeader('RateLimit-Limit', String(max))
    res.setHeader('RateLimit-Remaining', String(remaining))
    res.setHeader('RateLimit-Reset', String(resetSeconds))

    if (entry.count > max) {
      res.setHeader('Retry-After', String(resetSeconds))
      return res.status(429).json({
        success: false,
        status: 'error',
        message,
      })
    }

    return next()
  }
}
