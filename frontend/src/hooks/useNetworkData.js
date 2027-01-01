import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getBackendHealth,
  getConnectedDevices,
  getNetworkMetrics,
} from '../services/api'

const POLL_INTERVAL_MS = 5000
const DEVICES_REFRESH_EVERY_TICKS = 6
const MAX_HISTORY_POINTS = 18

function formatTimeLabel(isoTimestamp) {
  const date = isoTimestamp ? new Date(isoTimestamp) : new Date()
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function toChartPoint(metric) {
  return {
    time: formatTimeLabel(metric.timestamp),
    download: metric.downloadSpeed,
    upload: metric.uploadSpeed,
    latency: metric.latency,
    packetLoss: metric.packetLoss,
    bandwidth: metric.bandwidthUsage,
    networkStatus: metric.networkStatus,
    timestamp: metric.timestamp,
  }
}

/**
 * Manages backend health checks, simulated network metrics polling (every 5s),
 * and connected device fetching for the 6GNetAI dashboard.
 */
export function useNetworkData({ isPolling }) {
  const [backendStatus, setBackendStatus] = useState({
    status: 'checking',
    data: null,
    error: null,
    lastChecked: null,
  })
  const [metrics, setMetrics] = useState([])
  const [metricsLoading, setMetricsLoading] = useState(true)
  const [metricsError, setMetricsError] = useState(null)

  const [deviceState, setDeviceState] = useState({
    totalDevices: 0,
    onlineDevices: 0,
    offlineDevices: 0,
    devices: [],
    loading: true,
    error: null,
  })

  const healthAbortRef = useRef(null)
  const metricsAbortRef = useRef(null)
  const devicesAbortRef = useRef(null)
  const tickCountRef = useRef(0)
  const hasMetricsRef = useRef(false)
  const hasDevicesRef = useRef(false)

  const fetchHealth = useCallback(async ({ silent = false } = {}) => {
    healthAbortRef.current?.abort()
    const controller = new AbortController()
    healthAbortRef.current = controller

    if (!silent) {
      setBackendStatus((prev) => ({ ...prev, status: 'checking', error: null }))
    }

    try {
      const data = await getBackendHealth({ signal: controller.signal })
      if (data?.status !== 'ok') {
        throw new Error('Backend returned an unexpected health response.')
      }
      setBackendStatus({
        status: 'connected',
        data,
        error: null,
        lastChecked: new Date().toLocaleTimeString(),
      })
    } catch (error) {
      if (error.name === 'AbortError') return
      setBackendStatus({
        status: 'disconnected',
        data: null,
        error: error.message || 'Unable to connect to backend API.',
        lastChecked: new Date().toLocaleTimeString(),
      })
    }
  }, [])

  const fetchMetrics = useCallback(async ({ silent = false } = {}) => {
    metricsAbortRef.current?.abort()
    const controller = new AbortController()
    metricsAbortRef.current = controller

    if (!silent) {
      setMetricsLoading(true)
      setMetricsError(null)
    }

    try {
      const response = await getNetworkMetrics({ signal: controller.signal })
      if (!response?.success || !response?.data) {
        throw new Error('Backend returned an invalid metrics response.')
      }

      const point = toChartPoint(response.data)
      hasMetricsRef.current = true
      setMetrics((prev) => [...prev, point].slice(-MAX_HISTORY_POINTS))
      setMetricsError(null)
      setMetricsLoading(false)

      setBackendStatus((prev) =>
        prev.status === 'connected'
          ? { ...prev, lastChecked: new Date().toLocaleTimeString() }
          : {
              status: 'connected',
              data: prev.data,
              error: null,
              lastChecked: new Date().toLocaleTimeString(),
            },
      )
    } catch (error) {
      if (error.name === 'AbortError') return
      const message = error.message || 'Unable to fetch network metrics.'
      setMetricsError(message)
      setMetricsLoading(false)
      setBackendStatus((prev) => ({
        status: 'disconnected',
        data: prev.data,
        error: message,
        lastChecked: new Date().toLocaleTimeString(),
      }))
    }
  }, [])

  const fetchDevices = useCallback(async ({ silent = false } = {}) => {
    devicesAbortRef.current?.abort()
    const controller = new AbortController()
    devicesAbortRef.current = controller

    if (!silent) {
      setDeviceState((prev) => ({ ...prev, loading: true, error: null }))
    }

    try {
      const response = await getConnectedDevices({ signal: controller.signal })
      if (!response?.success || !response?.data) {
        throw new Error('Backend returned an invalid devices response.')
      }

      const {
        totalDevices = 0,
        onlineDevices = 0,
        offlineDevices = 0,
        devices = [],
      } = response.data

      hasDevicesRef.current = devices.length > 0
      setDeviceState({
        totalDevices,
        onlineDevices,
        offlineDevices,
        devices,
        loading: false,
        error: null,
      })
    } catch (error) {
      if (error.name === 'AbortError') return
      setDeviceState((prev) => ({
        ...prev,
        loading: false,
        error: error.message || 'Unable to fetch connected devices.',
      }))
    }
  }, [])

  // Fetch initial health, metrics, and devices on mount
  useEffect(() => {
    fetchHealth()
    fetchMetrics()
    fetchDevices()

    return () => {
      healthAbortRef.current?.abort()
      metricsAbortRef.current?.abort()
      devicesAbortRef.current?.abort()
    }
  }, [fetchHealth, fetchMetrics, fetchDevices])

  // Poll simulated metrics every 5 seconds while visible and polling is enabled.
  // Skipping ticks in hidden background tabs prevents multiple open tabs from
  // multiplying unnecessary backend and ML requests.
  useEffect(() => {
    if (!isPolling) return undefined

    const runTick = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        return
      }
      tickCountRef.current += 1
      fetchMetrics({ silent: true })

      if (tickCountRef.current % DEVICES_REFRESH_EVERY_TICKS === 0) {
        fetchDevices({ silent: true })
      }
    }

    const intervalId = setInterval(runTick, POLL_INTERVAL_MS)

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        fetchMetrics({ silent: hasMetricsRef.current })
      }
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange)
    }

    return () => {
      clearInterval(intervalId)
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
    }
  }, [isPolling, fetchMetrics, fetchDevices])

  const recordMetric = useCallback((metric) => {
    if (!metric) return
    const point = toChartPoint(metric)
    hasMetricsRef.current = true
    setMetrics((prev) => [...prev, point].slice(-MAX_HISTORY_POINTS))
    setMetricsError(null)
    setMetricsLoading(false)
    setBackendStatus((prev) =>
      prev.status === 'connected'
        ? { ...prev, lastChecked: new Date().toLocaleTimeString() }
        : {
            status: 'connected',
            data: prev.data,
            error: null,
            lastChecked: new Date().toLocaleTimeString(),
          },
    )
  }, [])

  const refreshNow = useCallback(() => {
    fetchMetrics({ silent: hasMetricsRef.current })
    fetchDevices({ silent: hasDevicesRef.current })
  }, [fetchMetrics, fetchDevices])

  const retryAll = useCallback(() => {
    fetchHealth()
    fetchMetrics({ silent: hasMetricsRef.current })
    fetchDevices({ silent: hasDevicesRef.current })
  }, [fetchHealth, fetchMetrics, fetchDevices])

  return {
    backendStatus,
    metrics,
    metricsLoading,
    metricsError,
    deviceState,
    recordMetric,
    refreshNow,
    retryAll,
  }
}
