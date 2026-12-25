import { Router } from 'express'
import {
  getBandwidthMetrics,
  getNetworkMetrics,
} from '../controllers/networkMetricsController.js'

const router = Router()

// GET /api/network/metrics
router.get('/metrics', getNetworkMetrics)

// GET /api/network/bandwidth
router.get('/bandwidth', getBandwidthMetrics)

export default router
