import config from '../config/env.js'

/**
 * Adds standard HTTP security headers to all API responses without
 * requiring additional third-party dependencies.
 */
export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()')
  res.setHeader('Cross-Origin-Resource-Policy', config.crossOriginResourcePolicy)
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
  res.setHeader('X-DNS-Prefetch-Control', 'off')
  next()
}
