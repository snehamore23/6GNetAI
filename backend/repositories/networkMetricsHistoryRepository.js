import config from '../config/env.js'
import {
  NETWORK_STATUSES,
  createNetworkMetric,
} from '../models/networkMetricModel.js'

function buildReadingSignature(metric) {
  return [
    metric.downloadSpeed,
    metric.uploadSpeed,
    metric.latency,
    metric.packetLoss,
    metric.bandwidthUsage,
    metric.networkStatus,
  ].join('|')
}

function round(value, decimals = 2) {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

/**
 * Repository contract (async methods so MongoDB/Mongoose can replace this later):
 * - saveMetric(metricInput) -> { saved: boolean, duplicate: boolean, record: object }
 * - getHistory({ page, limit, status, startDate, endDate }) -> { records, pagination }
 * - getAnalytics({ startDate, endDate }) -> { totalReadings, averages, statusDistribution, statusPercentages }
 * - isAvailable() -> boolean
 *
 * NOTE: This implementation uses a temporary IN-MEMORY store with zero external
 * dependencies and is kept completely separate from anomaly history. All stored
 * network metric history resets whenever the backend restarts.
 */
export class InMemoryNetworkMetricsHistoryRepository {
  constructor({ maxRecords = config.networkHistoryMaxRecords } = {}) {
    this.maxRecords = maxRecords
    this.records = []
    this.nextSeq = 1
    this.available = true
  }

  isAvailable() {
    return this.available
  }

  _assertAvailable() {
    if (!this.available) {
      const error = new Error('Network metrics history storage is currently unavailable.')
      error.statusCode = 503
      throw error
    }
  }

  _filterRecords({ status, startDate, endDate } = {}) {
    const startMs = startDate ? Date.parse(startDate) : null
    const endMs = endDate ? Date.parse(endDate) : null

    return this.records.filter((record) => {
      if (status && record.networkStatus !== status) {
        return false
      }

      const recordMs = Date.parse(record.timestamp)
      if (startMs !== null && recordMs < startMs) {
        return false
      }
      if (endMs !== null && recordMs > endMs) {
        return false
      }

      return true
    })
  }

  async saveMetric(metricInput) {
    this._assertAvailable()

    const normalized = createNetworkMetric(metricInput)
    const signature = buildReadingSignature(normalized)

    // Prevent duplicate consecutive readings
    const latest = this.records[0]
    if (latest && latest._signature === signature) {
      return { saved: false, duplicate: true, record: this._toPublicRecord(latest) }
    }

    const seq = this.nextSeq++
    const stored = Object.freeze({
      id: `MET-${String(seq).padStart(6, '0')}`,
      ...normalized,
      _signature: signature,
    })

    // Maintain newest-first order for fast paginated queries
    this.records.unshift(stored)

    // Keep history bounded by evicting the oldest reading
    if (this.records.length > this.maxRecords) {
      this.records.pop()
    }

    return { saved: true, duplicate: false, record: this._toPublicRecord(stored) }
  }

  _toPublicRecord(record) {
    return {
      id: record.id,
      downloadSpeed: record.downloadSpeed,
      uploadSpeed: record.uploadSpeed,
      latency: record.latency,
      packetLoss: record.packetLoss,
      bandwidthUsage: record.bandwidthUsage,
      networkStatus: record.networkStatus,
      timestamp: record.timestamp,
    }
  }

  async getHistory({
    page = 1,
    limit = 10,
    status = null,
    startDate = null,
    endDate = null,
  } = {}) {
    this._assertAvailable()

    const filtered = this._filterRecords({ status, startDate, endDate })
    const total = filtered.length
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit)
    const startIndex = (page - 1) * limit
    const slice = filtered
      .slice(startIndex, startIndex + limit)
      .map((record) => this._toPublicRecord(record))

    return {
      records: slice,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: totalPages > 0 && page < totalPages,
        hasPrevPage: page > 1 && totalPages > 0,
      },
    }
  }

  async getAnalytics({ startDate = null, endDate = null } = {}) {
    this._assertAvailable()

    const filtered = this._filterRecords({ startDate, endDate })
    const totalReadings = filtered.length

    const statusDistribution = Object.fromEntries(NETWORK_STATUSES.map((s) => [s, 0]))
    const statusPercentages = Object.fromEntries(NETWORK_STATUSES.map((s) => [s, 0]))

    if (totalReadings === 0) {
      return {
        totalReadings: 0,
        averages: {
          downloadSpeed: 0,
          uploadSpeed: 0,
          latency: 0,
          packetLoss: 0,
          bandwidthUsage: 0,
        },
        statusDistribution,
        statusPercentages,
      }
    }

    let sumDownload = 0
    let sumUpload = 0
    let sumLatency = 0
    let sumLoss = 0
    let sumBandwidth = 0

    for (const record of filtered) {
      sumDownload += record.downloadSpeed
      sumUpload += record.uploadSpeed
      sumLatency += record.latency
      sumLoss += record.packetLoss
      sumBandwidth += record.bandwidthUsage
      if (statusDistribution[record.networkStatus] !== undefined) {
        statusDistribution[record.networkStatus] += 1
      }
    }

    for (const status of NETWORK_STATUSES) {
      statusPercentages[status] = round((statusDistribution[status] / totalReadings) * 100)
    }

    return {
      totalReadings,
      averages: {
        downloadSpeed: round(sumDownload / totalReadings),
        uploadSpeed: round(sumUpload / totalReadings),
        latency: round(sumLatency / totalReadings),
        packetLoss: round(sumLoss / totalReadings),
        bandwidthUsage: round(sumBandwidth / totalReadings),
      },
      statusDistribution,
      statusPercentages,
    }
  }
}

// Separate singleton instance for network metrics history (never mixed with anomaly history)
export const networkMetricsHistoryRepository = new InMemoryNetworkMetricsHistoryRepository()
