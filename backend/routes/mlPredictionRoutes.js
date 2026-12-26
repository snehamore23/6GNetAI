import { Router } from 'express'
import { predictNetworkStatus } from '../controllers/mlPredictionController.js'

const router = Router()

// POST /api/ml/predict
router.post('/predict', predictNetworkStatus)

export default router
