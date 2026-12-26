import express from 'express'
import cors from 'cors'
import config from './config/env.js'
import healthRoutes from './routes/healthRoutes.js'
import mlPredictionRoutes from './routes/mlPredictionRoutes.js'
import networkMetricsRoutes from './routes/networkMetricsRoutes.js'
import { requestLogger } from './middleware/requestLogger.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'

const app = express()

// Core middleware
app.use(
  cors({
    origin: config.clientUrl,
  })
)
app.use(express.json())
app.use(requestLogger)

// API routes
app.use('/api/health', healthRoutes)
app.use('/api/network', networkMetricsRoutes)
app.use('/api/ml', mlPredictionRoutes)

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
