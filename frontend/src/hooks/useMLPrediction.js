import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getMLPrediction } from '../services/api'

function toPredictionInput(metric) {
  return {
    download_speed: metric.download,
    upload_speed: metric.upload,
    latency: metric.latency,
    packet_loss: metric.packetLoss,
    bandwidth_usage: metric.bandwidth,
  }
}

function getMetricSignature(metric) {
  if (!metric) return null
  return [
    metric.timestamp ?? '',
    metric.download,
    metric.upload,
    metric.latency,
    metric.packetLoss,
    metric.bandwidth,
  ].join('|')
}

/**
 * Sends the latest simulated network metrics to POST /api/ml/predict and
 * tracks the real ML model prediction, confidence, probabilities, and errors.
 */
export function useMLPrediction(latestMetric) {
  const [state, setState] = useState({
    prediction: null,
    input: null,
    loading: false,
    error: null,
    lastPredictedAt: null,
  })

  const abortRef = useRef(null)
  const lastSignatureRef = useRef(null)
  const latestMetricRef = useRef(latestMetric)
  latestMetricRef.current = latestMetric

  const runPrediction = useCallback(async (metric, { force = false } = {}) => {
    if (!metric) return

    const signature = getMetricSignature(metric)
    if (!force && signature === lastSignatureRef.current) {
      return
    }
    lastSignatureRef.current = signature

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setState((prev) => ({
      ...prev,
      loading: true,
      error: null,
    }))

    try {
      const response = await getMLPrediction(toPredictionInput(metric), {
        signal: controller.signal,
      })

      if (!response?.success || !response?.prediction?.network_status) {
        throw new Error('ML service returned an invalid prediction response.')
      }

      setState({
        prediction: response.prediction,
        input: response.input ?? toPredictionInput(metric),
        loading: false,
        error: null,
        lastPredictedAt: new Date().toLocaleTimeString(),
      })
    } catch (error) {
      if (error.name === 'AbortError') {
        if (abortRef.current === controller) {
          lastSignatureRef.current = null
        }
        return
      }
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error.message || 'ML prediction service is unavailable.',
      }))
    }
  }, [])

  useEffect(() => {
    if (!latestMetric) return undefined
    runPrediction(latestMetric)
    return undefined
  }, [latestMetric, runPrediction])

  // Cancel any in-flight request on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const retryPrediction = useCallback(() => {
    if (!latestMetricRef.current) return
    runPrediction(latestMetricRef.current, { force: true })
  }, [runPrediction])

  return useMemo(
    () => ({
      ...state,
      retryPrediction,
    }),
    [state, retryPrediction],
  )
}
