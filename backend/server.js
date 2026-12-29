import express from 'express'
import cors from 'cors'
import config from './config/env.js'
import anomalyDetectionRoutes from './routes/anomalyDetectionRoutes.js'
import anomalyHistoryRoutes from './routes/anomalyHistoryRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import mlPredictionRoutes from './routes/mlPredictionRoutes.js'
import networkMetricsRoutes from './routes/networkMetricsRoutes.js'
import { requestLogger } from './middleware/requestLogger.js'
import { securityHeaders } from './middleware/securityHeaders.js'
import { createRateLimiter } from './middleware/rateLimiter.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'

const app = express()

// Disable X-Powered-By header to avoid fingerprinting Express
app.disable('x-powered-by')

// Configure proxy trust explicitly (false locally; set TRUST_PROXY=1 on Render)
app.set('trust proxy', config.trustProxy)

// Security headers & CORS
app.use(securityHeaders)
app.use(
  cors({
    origin: config.clientUrl,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
    credentials: false,
    maxAge: 600,
  })
)

// Request body parsing with strict size limit
app.use(express.json({ limit: config.jsonBodyLimit, strict: true }))
app.use(requestLogger)

// General API rate limiter
const apiRateLimiter = createRateLimiter({
  windowMs: config.apiRateLimitWindowMs,
  max: config.apiRateLimitMax,
  message: 'Too many API requests. Please slow down and try again shortly.',
})
app.use('/api', apiRateLimiter)

// API routes
app.use('/api/health', healthRoutes)
app.use('/api/network', networkMetricsRoutes)
app.use('/api/ml', mlPredictionRoutes)
app.use('/api/ml', anomalyDetectionRoutes)
app.use('/api/ml', anomalyHistoryRoutes)

// Fallback and error-handling middleware (must come after routes)
app.use(notFound)
app.use(errorHandler)

// Start the server (Express 5 passes listen errors to the callback)
const server = app.listen(config.port, (err) => {
  if (err) {
    console.error(`Failed to start server on port ${config.port}: ${err.message}`)
    process.exit(1)
  }
  console.log(`6GNetAI backend running in ${config.nodeEnv} mode on http://localhost:${config.port}`)
})

export { app, server }
