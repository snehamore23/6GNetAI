import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getNetworkHealth } from '../services/api'

/**
 * Fetches weighted network health score (0–100), health category, metric-level
 * breakdown, actionable recommendations, and confirmed anomaly status from
 * GET /api/network/health.
 */
export function useNetworkHealth(latestMetric) {
  const [state, setState] = useState({
    health: null,
    loading: true,
    error: null,
  })

  const abortRef = useRef(null)
  const lastMetricTsRef = useRef(null)
  const hasDataRef = useRef(false)

  const fetchHealth = useCallback(async ({ silent = false } = {}) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    if (!silent) {
      setState((prev) => ({ ...prev, loading: true, error: null }))
    }

    try {
      const response = await getNetworkHealth({ signal: controller.signal })
      if (
        !response?.success ||
        !response?.data ||
        typeof response.data.healthScore !== 'number'
      ) {
        throw new Error('Backend returned an invalid network health response.')
      }

      hasDataRef.current = true
      setState({
        health: response.data,
        loading: false,
        error: null,
      })
    } catch (error) {
      if (error.name === 'AbortError') {
        if (abortRef.current === controller) {
          lastMetricTsRef.current = null
        }
        return
      }
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error.message || 'Unable to fetch network health score.',
      }))
    }
  }, [])

  // Initial fetch once metrics are present (or immediately on mount fallback)
  useEffect(() => {
    const ts = latestMetric?.timestamp ?? '__initial__'
    if (!latestMetric && hasDataRef.current) return undefined
    if (ts === lastMetricTsRef.current) return undefined

    lastMetricTsRef.current = ts
    fetchHealth({ silent: hasDataRef.current })
    return undefined
  }, [latestMetric, fetchHealth])

  // Cancel any pending request on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const retryHealth = useCallback(() => {
    lastMetricTsRef.current = null
    fetchHealth({ silent: false })
  }, [fetchHealth])

  return useMemo(
    () => ({
      ...state,
      retryHealth,
    }),
    [state, retryHealth],
  )
}
