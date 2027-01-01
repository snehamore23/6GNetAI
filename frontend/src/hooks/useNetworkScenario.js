import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getScenarioStatus,
  resetScenario as resetScenarioApi,
  startScenario as startScenarioApi,
} from '../services/api'

const DEFAULT_SCENARIOS = [
  {
    id: 'normal',
    name: 'Normal Network',
    description: 'Balanced simulated throughput, low latency, and minimal packet loss.',
    severity: 'normal',
  },
  {
    id: 'high_traffic',
    name: 'High Traffic',
    description: 'Heavy simulated demand pushing bandwidth utilization and delay upward.',
    severity: 'warning',
  },
  {
    id: 'critical_congestion',
    name: 'Critical Congestion',
    description: 'Severe simulated saturation with sharp throughput drops and high delay.',
    severity: 'critical',
  },
  {
    id: 'latency_spike',
    name: 'Latency Spike',
    description: 'Sudden simulated round-trip delay surge while bandwidth stays moderate.',
    severity: 'critical',
  },
  {
    id: 'packet_loss',
    name: 'Packet Loss',
    description: 'Elevated simulated packet drops simulating degraded link stability.',
    severity: 'critical',
  },
]

/**
 * Coordinates the backend Network Scenario Simulator state with the dashboard.
 * When a scenario starts or resets, immediately forwards the returned fresh
 * metric to onMetricUpdate so charts, KPIs, ML prediction, and anomaly
 * detection reflect the change right away.
 */
export function useNetworkScenario({ onMetricUpdate } = {}) {
  const [state, setState] = useState({
    scenarios: DEFAULT_SCENARIOS,
    activeScenario: null,
    isScenarioActive: false,
    startedAt: null,
    loading: true,
    actionLoading: null, // 'start' | 'reset' | null
    error: null,
  })

  const statusAbortRef = useRef(null)
  const actionAbortRef = useRef(null)
  const onMetricUpdateRef = useRef(onMetricUpdate)
  onMetricUpdateRef.current = onMetricUpdate

  const applyServerState = useCallback((data) => {
    setState((prev) => ({
      ...prev,
      scenarios:
        Array.isArray(data.scenarios) && data.scenarios.length > 0
          ? data.scenarios
          : prev.scenarios,
      activeScenario: data.scenario ?? null,
      isScenarioActive: Boolean(data.active && data.scenario),
      startedAt: data.startedAt ?? null,
      loading: false,
      actionLoading: null,
      error: null,
    }))
  }, [])

  const fetchStatus = useCallback(async () => {
    statusAbortRef.current?.abort()
    const controller = new AbortController()
    statusAbortRef.current = controller

    setState((prev) => ({ ...prev, loading: true, error: null }))

    try {
      const response = await getScenarioStatus({ signal: controller.signal })
      if (!response?.success || !response?.data) {
        throw new Error('Backend returned an invalid scenario status response.')
      }
      applyServerState(response.data)
    } catch (error) {
      if (error.name === 'AbortError') return
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error.message || 'Unable to load scenario simulator status.',
      }))
    }
  }, [applyServerState])

  useEffect(() => {
    fetchStatus()
    return () => {
      statusAbortRef.current?.abort()
      actionAbortRef.current?.abort()
    }
  }, [fetchStatus])

  const start = useCallback(
    async (scenarioId) => {
      if (!scenarioId) return false

      actionAbortRef.current?.abort()
      const controller = new AbortController()
      actionAbortRef.current = controller

      setState((prev) => ({
        ...prev,
        actionLoading: 'start',
        error: null,
      }))

      try {
        const response = await startScenarioApi(scenarioId, {
          signal: controller.signal,
        })
        if (!response?.success || !response?.data) {
          throw new Error('Backend returned an invalid scenario start response.')
        }
        applyServerState(response.data)
        if (response.data.metric) {
          onMetricUpdateRef.current?.(response.data.metric)
        }
        return true
      } catch (error) {
        if (error.name === 'AbortError') return false
        setState((prev) => ({
          ...prev,
          actionLoading: null,
          error: error.message || 'Unable to start the selected scenario.',
        }))
        return false
      }
    },
    [applyServerState],
  )

  const reset = useCallback(async () => {
    actionAbortRef.current?.abort()
    const controller = new AbortController()
    actionAbortRef.current = controller

    setState((prev) => ({
      ...prev,
      actionLoading: 'reset',
      error: null,
    }))

    try {
      const response = await resetScenarioApi({ signal: controller.signal })
      if (!response?.success || !response?.data) {
        throw new Error('Backend returned an invalid scenario reset response.')
      }
      applyServerState(response.data)
      if (response.data.metric) {
        onMetricUpdateRef.current?.(response.data.metric)
      }
      return true
    } catch (error) {
      if (error.name === 'AbortError') return false
      setState((prev) => ({
        ...prev,
        actionLoading: null,
        error: error.message || 'Unable to reset scenario simulation.',
      }))
      return false
    }
  }, [applyServerState])

  return useMemo(
    () => ({
      ...state,
      start,
      reset,
      refresh: fetchStatus,
    }),
    [state, start, reset, fetchStatus],
  )
}
