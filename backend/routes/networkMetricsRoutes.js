import { Router } from 'express'
import {
  getBandwidthMetrics,
  getConnectedDevices,
  getLatencyMetrics,
  getNetworkMetrics,
} from '../controllers/networkMetricsController.js'

const router = Router()

// GET /api/network/metrics
router.get('/metrics', getNetworkMetrics)

// GET /api/network/bandwidth
router.get('/bandwidth', getBandwidthMetrics)

// GET /api/network/latency
router.get('/latency', getLatencyMetrics)

// GET /api/network/devices
router.get('/devices', getConnectedDevices)

export default router
