import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getNetworkInsights } from '../services/api'

/**
 * Fetches deterministic rule-based network insights from GET /api/network/insights
 * while the AI Insights tab is active, refreshing quietly when new metrics arrive.
 */
export function useNetworkInsights(latestMetric, { enabled = false } = {}) {
  const [state, setState] = useState({
    insights: null,
    loading: false,
    error: null,
  })

  const abortRef = useRef(null)
  const lastMetricTsRef = useRef(null)
  const hasDataRef = useRef(false)

  const fetchInsights = useCallback(async ({ silent = false } = {}) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    if (!silent) {
      setState((prev) => ({ ...prev, loading: true, error: null }))
    }

    try {
      const response = await getNetworkInsights({ signal: controller.signal })
      if (!response?.success || !response?.data?.overallSummary) {
        throw new Error('Backend returned an invalid network insights response.')
      }

      hasDataRef.current = true
      setState({
        insights: response.data,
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
        error: error.message || 'Unable to load network insights.',
      }))
    }
  }, [])

  // Fetch when the AI Insights tab opens
  useEffect(() => {
    if (!enabled) return undefined
    const ts = latestMetric?.timestamp ?? '__initial__'
    if (hasDataRef.current && ts === lastMetricTsRef.current) return undefined
    lastMetricTsRef.current = ts
    fetchInsights({ silent: hasDataRef.current })
    return () => {
      abortRef.current?.abort()
    }
  }, [enabled, latestMetric, fetchInsights])

  const refreshInsights = useCallback(() => {
    lastMetricTsRef.current = null
    fetchInsights({ silent: false })
  }, [fetchInsights])

  return useMemo(
    () => ({
      ...state,
      refreshInsights,
    }),
    [state, refreshInsights],
  )
}
