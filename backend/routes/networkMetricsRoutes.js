import { Router } from 'express'
import {
  getNetworkAnalytics,
  getNetworkHistory,
} from '../controllers/networkAnalyticsController.js'
import { getNetworkHealth } from '../controllers/networkHealthController.js'
import { getNetworkInsights } from '../controllers/networkInsightsController.js'
import {
  getBandwidthMetrics,
  getConnectedDevices,
  getLatencyMetrics,
  getNetworkMetrics,
} from '../controllers/networkMetricsController.js'
import {
  getScenarioStatus,
  resetNetworkScenario,
  startNetworkScenario,
} from '../controllers/networkScenarioController.js'

const router = Router()

// GET /api/network/metrics
router.get('/metrics', getNetworkMetrics)

// GET /api/network/bandwidth
router.get('/bandwidth', getBandwidthMetrics)

// GET /api/network/latency
router.get('/latency', getLatencyMetrics)

// GET /api/network/devices
router.get('/devices', getConnectedDevices)

// GET /api/network/history
router.get('/history', getNetworkHistory)

// GET /api/network/analytics
router.get('/analytics', getNetworkAnalytics)

// GET /api/network/health
router.get('/health', getNetworkHealth)

// GET /api/network/insights
router.get('/insights', getNetworkInsights)

// GET /api/network/scenario
router.get('/scenario', getScenarioStatus)

// POST /api/network/scenario/start
router.post('/scenario/start', startNetworkScenario)

// POST /api/network/scenario/reset
router.post('/scenario/reset', resetNetworkScenario)

export default router
