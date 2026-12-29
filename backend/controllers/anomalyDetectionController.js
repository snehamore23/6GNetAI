import { anomalyDetectionClient } from '../services/anomalyDetectionClient.js'

/**
 * Anomaly detection controller.
 * Expects req.body to be validated and sanitized by validatePredictionInput.
 * Delegates to the shared anomalyDetectionClient so identical metric readings
 * reuse the cached/in-flight FastAPI result without duplicate inference calls.
 */
export async function detectNetworkAnomaly(req, res, next) {
  try {
    const result = await anomalyDetectionClient.detect(req.body)

    if (!result.ok) {
      const errorBody = {
        success: false,
        status: 'error',
        message: result.message,
      }
      if (result.status === 422 && result.details !== undefined) {
        errorBody.details = result.details
      }
      return res.status(result.status).json(errorBody)
    }

    return res.status(200).json({
      ...result.data,
      history_stored: result.historyStored,
    })
  } catch (error) {
    return next(error)
  }
}
