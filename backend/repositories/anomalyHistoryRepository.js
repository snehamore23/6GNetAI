import { createAnomalyHistoryRecord } from '../models/anomalyHistoryModel.js'

const DEFAULT_MAX_RECORDS = 1000

/**
 * Repository contract (async methods so MongoDB/Mongoose can replace this later):
 * - saveDetection(recordInput) -> { saved: boolean, duplicate: boolean, record: object }
 * - getHistory({ page, limit, classification, startDate, endDate }) -> { records, pagination }
 * - getStats({ startDate, endDate }) -> { totalDetections, normalReadings, anomaliesDetected, anomalyPercentage, normalPercentage }
 * - isAvailable() -> boolean
 *
 * NOTE: This implementation uses a temporary IN-MEMORY store with zero external
 * dependencies. All stored anomaly history resets whenever the backend restarts.
 */
export class InMemoryAnomalyHistoryRepository {
  constructor({ maxRecords = DEFAULT_MAX_RECORDS } = {}) {
    this.maxRecords = maxRecords
    this.records = []
    this.fingerprints = new Set()
    this.nextSeq = 1
    this.available = true
  }

  isAvailable() {
    return this.available
  }

  _assertAvailable() {
    if (!this.available) {
      const error = new Error('Anomaly history storage is currently unavailable.')
      error.statusCode = 503
      throw error
    }
  }

  _filterRecords({ classification, startDate, endDate } = {}) {
    const startMs = startDate ? Date.parse(startDate) : null
    const endMs = endDate ? Date.parse(endDate) : null

    return this.records.filter((record) => {
      if (classification && record.classification !== classification) {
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

  async saveDetection(recordInput) {
    this._assertAvailable()

    const normalized = createAnomalyHistoryRecord(recordInput)

    // Prevent duplicate records for identical metric readings
    if (this.fingerprints.has(normalized.fingerprint)) {
      const existing = this.records.find((r) => r.fingerprint === normalized.fingerprint)
      return { saved: false, duplicate: true, record: existing ?? null }
    }

    const seq = this.nextSeq++
    const stored = Object.freeze({
      id: `ANM-${String(seq).padStart(6, '0')}`,
      ...normalized,
    })

    // Maintain newest-first order in memory for fast paginated reads
    this.records.unshift(stored)
    this.fingerprints.add(stored.fingerprint)

    // Keep memory bounded by evicting the oldest record
    if (this.records.length > this.maxRecords) {
      const evicted = this.records.pop()
      if (evicted) {
        this.fingerprints.delete(evicted.fingerprint)
      }
    }

    return { saved: true, duplicate: false, record: stored }
  }

  async getHistory({
    page = 1,
    limit = 10,
    classification = null,
    startDate = null,
    endDate = null,
  } = {}) {
    this._assertAvailable()

    const filtered = this._filterRecords({ classification, startDate, endDate })
    const total = filtered.length
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit)
    const startIndex = (page - 1) * limit
    const slice = filtered.slice(startIndex, startIndex + limit).map((record) => ({
      id: record.id,
      anomaly_detected: record.anomaly_detected,
      anomaly_score: record.anomaly_score,
      classification: record.classification,
      download_speed: record.download_speed,
      upload_speed: record.upload_speed,
      latency: record.latency,
      packet_loss: record.packet_loss,
      bandwidth_usage: record.bandwidth_usage,
      timestamp: record.timestamp,
    }))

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

  async getStats({ startDate = null, endDate = null } = {}) {
    this._assertAvailable()

    const filtered = this._filterRecords({ startDate, endDate })
    const totalDetections = filtered.length
    const anomaliesDetected = filtered.filter((r) => r.anomaly_detected).length
    const normalReadings = totalDetections - anomaliesDetected

    const anomalyPercentage =
      totalDetections > 0
        ? Number(((anomaliesDetected / totalDetections) * 100).toFixed(2))
        : 0
    const normalPercentage =
      totalDetections > 0
        ? Number(((normalReadings / totalDetections) * 100).toFixed(2))
        : 0

    return {
      totalDetections,
      normalReadings,
      anomaliesDetected,
      anomalyPercentage,
      normalPercentage,
    }
  }
}

// Shared repository singleton (swap this instance for a MongoDB implementation later)
export const anomalyHistoryRepository = new InMemoryAnomalyHistoryRepository()
