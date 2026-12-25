import express from 'express'
import cors from 'cors'
import config from './config/env.js'
import healthRoutes from './routes/healthRoutes.js'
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

// Fallback and error-handling middleware (must come after routes)
app.use(notFound)
app.use(errorHandler)

// Start the server
const server = app.listen(config.port, () => {
  console.log(`6GNetAI backend running in ${config.nodeEnv} mode on http://localhost:${config.port}`)
})

export { app, server }
