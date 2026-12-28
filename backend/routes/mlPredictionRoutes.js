import { Router } from 'express'
import config from '../config/env.js'
import { predictNetworkStatus } from '../controllers/mlPredictionController.js'
import { createRateLimiter } from '../middleware/rateLimiter.js'
import { validatePredictionInput } from '../middleware/validatePredictionInput.js'

const router = Router()

const mlRateLimiter = createRateLimiter({
  windowMs: config.mlRateLimitWindowMs,
  max: config.mlRateLimitMax,
  message: 'Too many prediction requests. Please wait before retrying.',
})

// POST /api/ml/predict
router.post('/predict', mlRateLimiter, validatePredictionInput, predictNetworkStatus)

export default router
