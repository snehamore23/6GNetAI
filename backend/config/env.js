import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load variables from backend/.env regardless of the working directory
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const parsedMlTimeout = Number(process.env.ML_SERVICE_TIMEOUT_MS)

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mlServiceUrl: (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(
    /\/+$/,
    ''
  ),
  mlServiceTimeoutMs:
    Number.isFinite(parsedMlTimeout) && parsedMlTimeout > 0
      ? parsedMlTimeout
      : 5000,
}

export default config
