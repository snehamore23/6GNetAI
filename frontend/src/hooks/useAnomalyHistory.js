import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getAnomalyHistory, getAnomalyStats } from '../services/api'

const DEFAULT_LIMIT = 8

/**
 * Manages paginated anomaly detection history, Normal/Anomaly filtering,
 * date-range filtering, and summary statistics from the backend API.
 *
 * NOTE: History is currently backed by a temporary in-memory store on the
 * backend and resets when the Express server restarts.
 */
export function useAnomalyHistory(latestDetectionResult, { enabled = false } = {}) {
  const [filters, setFilters] = useState({
    page: 1,
    limit: DEFAULT_LIMIT,
    classification: '',
    startDate: '',
    endDate: '',
  })

  const [state, setState] = useState({
    records: [],
    pagination: {
      page: 1,
      limit: DEFAULT_LIMIT,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    },
    stats: {
      totalDetections: 0,
      normalReadings: 0,
      anomaliesDetected: 0,
      anomalyPercentage: 0,
      normalPercentage: 0,
    },
    storage: 'in-memory',
    temporary: true,
    loading: true,
    error: null,
  })

  const abortRef = useRef(null)
  const lastResultTimestampRef = useRef(null)
  const hasDataRef = useRef(false)

  const fetchAll = useCallback(async (activeFilters, { silent = false } = {}) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    if (!silent) {
      setState((prev) => ({ ...prev, loading: true, error: null }))
    }

    try {
      const statsParams = {
        startDate: activeFilters.startDate,
        endDate: activeFilters.endDate,
      }

      const [historyRes, statsRes] = await Promise.all([
        getAnomalyHistory(activeFilters, { signal: controller.signal }),
        getAnomalyStats(statsParams, { signal: controller.signal }),
      ])

      if (!historyRes?.success || !statsRes?.success) {
        throw new Error('Unable to load anomaly history from backend.')
      }

      hasDataRef.current = true
      setState({
        records: historyRes.data ?? [],
        pagination: historyRes.pagination ?? {
          page: activeFilters.page,
          limit: activeFilters.limit,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPrevPage: false,
        },
        stats: statsRes.data ?? {
          totalDetections: 0,
          normalReadings: 0,
          anomaliesDetected: 0,
          anomalyPercentage: 0,
          normalPercentage: 0,
        },
        storage: historyRes.storage ?? 'in-memory',
        temporary: Boolean(historyRes.temporary),
        loading: false,
        error: null,
      })
    } catch (error) {
      if (error.name === 'AbortError') return
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error.message || 'Unable to load anomaly history.',
      }))
    }
  }, [])

  // Fetch on mount/open and whenever filters/page change while tab is active
  useEffect(() => {
    if (!enabled) return undefined
    fetchAll(filters, { silent: hasDataRef.current })
    return () => {
      abortRef.current?.abort()
    }
  }, [enabled, filters, fetchAll])

  // Refresh quietly whenever a new actual detection result arrives while tab is open
  useEffect(() => {
    if (!enabled) return
    const ts = latestDetectionResult?.timestamp
    if (!ts || ts === lastResultTimestampRef.current) return
    lastResultTimestampRef.current = ts
    fetchAll(filters, { silent: true })
  }, [enabled, latestDetectionResult, filters, fetchAll])

  const setClassification = useCallback((classification) => {
    setFilters((prev) => ({ ...prev, classification, page: 1 }))
  }, [])

  const setPage = useCallback((page) => {
    setFilters((prev) => ({ ...prev, page: Math.max(1, page) }))
  }, [])

  const setDateRange = useCallback((startDate, endDate) => {
    setFilters((prev) => ({ ...prev, startDate, endDate, page: 1 }))
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({
      page: 1,
      limit: DEFAULT_LIMIT,
      classification: '',
      startDate: '',
      endDate: '',
    })
  }, [])

  const refreshHistory = useCallback(() => {
    fetchAll(filters, { silent: false })
  }, [filters, fetchAll])

  return useMemo(
    () => ({
      ...state,
      filters,
      setClassification,
      setPage,
      setDateRange,
      clearFilters,
      refreshHistory,
    }),
    [
      state,
      filters,
      setClassification,
      setPage,
      setDateRange,
      clearFilters,
      refreshHistory,
    ],
  )
}
