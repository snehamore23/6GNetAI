import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getNetworkAnalytics, getNetworkHistory } from '../services/api'

const DEFAULT_LIMIT = 8
const TREND_LIMIT = 30

function formatTimeLabel(isoTimestamp) {
  const date = isoTimestamp ? new Date(isoTimestamp) : new Date()
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function toChartPoint(record) {
  return {
    time: formatTimeLabel(record.timestamp),
    download: record.downloadSpeed,
    upload: record.uploadSpeed,
    latency: record.latency,
    packetLoss: record.packetLoss,
    bandwidth: record.bandwidthUsage,
    networkStatus: record.networkStatus,
    timestamp: record.timestamp,
  }
}

/**
 * Fetches paginated network metric history, trend points (for Recharts), and
 * aggregated performance analytics from the Express backend.
 *
 * NOTE: History is currently backed by a temporary in-memory store and resets
 * when the Express backend restarts.
 */
export function useNetworkAnalytics(latestMetric, { enabled = false } = {}) {
  const [filters, setFilters] = useState({
    page: 1,
    limit: DEFAULT_LIMIT,
    status: '',
    startDate: '',
    endDate: '',
  })

  const [state, setState] = useState({
    records: [],
    trendData: [],
    pagination: {
      page: 1,
      limit: DEFAULT_LIMIT,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    },
    analytics: {
      totalReadings: 0,
      averages: {
        downloadSpeed: 0,
        uploadSpeed: 0,
        latency: 0,
        packetLoss: 0,
        bandwidthUsage: 0,
      },
      statusDistribution: {
        Optimal: 0,
        Normal: 0,
        Warning: 0,
        Critical: 0,
      },
      statusPercentages: {
        Optimal: 0,
        Normal: 0,
        Warning: 0,
        Critical: 0,
      },
    },
    storage: 'in-memory',
    temporary: true,
    loading: false,
    error: null,
  })

  const abortRef = useRef(null)
  const lastMetricTsRef = useRef(null)
  const hasDataRef = useRef(false)

  const fetchAll = useCallback(async (activeFilters, { silent = false } = {}) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    if (!silent) {
      setState((prev) => ({ ...prev, loading: true, error: null }))
    }

    try {
      const dateParams = {
        startDate: activeFilters.startDate,
        endDate: activeFilters.endDate,
      }

      const [historyRes, trendRes, analyticsRes] = await Promise.all([
        getNetworkHistory(activeFilters, { signal: controller.signal }),
        getNetworkHistory(
          { page: 1, limit: TREND_LIMIT, ...dateParams },
          { signal: controller.signal },
        ),
        getNetworkAnalytics(dateParams, { signal: controller.signal }),
      ])

      if (!historyRes?.success || !trendRes?.success || !analyticsRes?.success) {
        throw new Error('Unable to load network analytics from backend.')
      }

      // Reverse newest-first API records into chronological order for trend charts
      const chronologicalTrend = [...(trendRes.data ?? [])]
        .reverse()
        .map(toChartPoint)

      hasDataRef.current = true
      setState({
        records: historyRes.data ?? [],
        trendData: chronologicalTrend,
        pagination: historyRes.pagination ?? {
          page: activeFilters.page,
          limit: activeFilters.limit,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPrevPage: false,
        },
        analytics: analyticsRes.data,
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
        error: error.message || 'Unable to load network analytics.',
      }))
    }
  }, [])

  // Fetch when the Network Analytics tab is active or filters change
  useEffect(() => {
    if (!enabled) return undefined
    fetchAll(filters, { silent: hasDataRef.current })
    return () => {
      abortRef.current?.abort()
    }
  }, [enabled, filters, fetchAll])

  // Silently refresh when a new metric reading arrives while tab is open
  useEffect(() => {
    if (!enabled) return
    const ts = latestMetric?.timestamp
    if (!ts || ts === lastMetricTsRef.current) return
    lastMetricTsRef.current = ts
    fetchAll(filters, { silent: true })
  }, [enabled, latestMetric, filters, fetchAll])

  const setStatus = useCallback((status) => {
    setFilters((prev) => ({ ...prev, status, page: 1 }))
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
      status: '',
      startDate: '',
      endDate: '',
    })
  }, [])

  const refreshAnalytics = useCallback(() => {
    fetchAll(filters, { silent: false })
  }, [filters, fetchAll])

  return useMemo(
    () => ({
      ...state,
      filters,
      setStatus,
      setPage,
      setDateRange,
      clearFilters,
      refreshAnalytics,
    }),
    [state, filters, setStatus, setPage, setDateRange, clearFilters, refreshAnalytics],
  )
}
