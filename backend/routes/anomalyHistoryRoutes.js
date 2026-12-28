import { Router } from 'express'
import {
  getAnomalyHistory,
  getAnomalyStats,
} from '../controllers/anomalyHistoryController.js'

const router = Router()

// GET /api/ml/anomaly-history
router.get('/anomaly-history', getAnomalyHistory)

// GET /api/ml/anomaly-stats
router.get('/anomaly-stats', getAnomalyStats)

export default router
