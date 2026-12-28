import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getAnomalyDetection } from '../services/api'

function toAnomalyInput(metric) {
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
 * Sends the latest simulated network metrics to POST /api/ml/anomaly-detection
 * and tracks the Isolation Forest anomaly result, score, timestamp, and errors.
 */
export function useAnomalyDetection(latestMetric) {
  const [state, setState] = useState({
    result: null,
    loading: false,
    error: null,
    lastCheckedAt: null,
  })

  const abortRef = useRef(null)
  const lastSignatureRef = useRef(null)
  const latestMetricRef = useRef(latestMetric)
  latestMetricRef.current = latestMetric

  const runDetection = useCallback(async (metric, { force = false } = {}) => {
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
      const response = await getAnomalyDetection(toAnomalyInput(metric), {
        signal: controller.signal,
      })

      const validClassification =
        response?.classification === 'Normal' || response?.classification === 'Anomaly'

      if (
        !response?.success ||
        typeof response.anomaly_detected !== 'boolean' ||
        typeof response.anomaly_score !== 'number' ||
        !Number.isFinite(response.anomaly_score) ||
        !validClassification
      ) {
        throw new Error('Anomaly detection service returned an invalid response.')
      }

      const checkedTime = response.timestamp
        ? new Date(response.timestamp).toLocaleTimeString()
        : new Date().toLocaleTimeString()

      setState({
        result: {
          anomaly_detected: response.anomaly_detected,
          anomaly_score: response.anomaly_score,
          classification: response.classification,
          input: response.input ?? toAnomalyInput(metric),
          timestamp: response.timestamp ?? null,
        },
        loading: false,
        error: null,
        lastCheckedAt: checkedTime,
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
        error: error.message || 'Anomaly detection service is unavailable.',
      }))
    }
  }, [])

  useEffect(() => {
    if (!latestMetric) return undefined
    runDetection(latestMetric)
    return undefined
  }, [latestMetric, runDetection])

  // Cancel any in-flight request on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const retryDetection = useCallback(() => {
    if (!latestMetricRef.current) return
    runDetection(latestMetricRef.current, { force: true })
  }, [runDetection])

  return useMemo(
    () => ({
      ...state,
      retryDetection,
    }),
    [state, retryDetection],
  )
}
