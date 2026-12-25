import config from '../config/env.js'

/**
 * Health check controller.
 * Returns basic server status information so we can confirm the API is running.
 */
export function getHealthStatus(req, res) {
  res.status(200).json({
    status: 'ok',
    service: '6GNetAI Backend API',
    environment: config.nodeEnv,
    uptime: Number(process.uptime().toFixed(2)),
    timestamp: new Date().toISOString(),
  })
}
