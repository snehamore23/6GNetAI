import { Router } from 'express'
import { getNetworkMetrics } from '../controllers/networkMetricsController.js'

const router = Router()

// GET /api/network/metrics
router.get('/metrics', getNetworkMetrics)

export default router
