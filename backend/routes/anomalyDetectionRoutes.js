import { Router } from 'express'
import config from '../config/env.js'
import { detectNetworkAnomaly } from '../controllers/anomalyDetectionController.js'
import { createRateLimiter } from '../middleware/rateLimiter.js'
import { validatePredictionInput } from '../middleware/validatePredictionInput.js'

const router = Router()

const anomalyRateLimiter = createRateLimiter({
  windowMs: config.mlRateLimitWindowMs,
  max: config.mlRateLimitMax,
  message: 'Too many anomaly detection requests. Please wait before retrying.',
})

// POST /api/ml/anomaly-detection
router.post(
  '/anomaly-detection',
  anomalyRateLimiter,
  validatePredictionInput,
  detectNetworkAnomaly
)

export default router
