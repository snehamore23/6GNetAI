import { memo } from 'react'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Database,
  History,
  RefreshCw,
} from 'lucide-react'

function formatTimestamp(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString()
}

function formatScore(score) {
  if (typeof score !== 'number' || !Number.isFinite(score)) return '—'
  return `${score > 0 ? '+' : ''}${score.toFixed(4)}`
}

function AnomalyHistoryPanel({ historyState }) {
  const {
    records,
    pagination,
    stats,
    temporary,
    loading,
    error,
    filters,
    setClassification,
    setPage,
    setDateRange,
    clearFilters,
    refreshHistory,
  } = historyState

  const hasActiveFilters =
    Boolean(filters.classification) ||
    Boolean(filters.startDate) ||
    Boolean(filters.endDate)

  return (
    <div className="card-surface rounded-2xl p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neon-purple/15 text-neon-purple ring-1 ring-neon-purple/35">
            <History className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Anomaly History &amp; Analytics
            </h2>
            <p className="text-xs text-slate-400">
              Verified Isolation Forest detection records and trends
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {temporary && (
            <span
              title="Anomaly history is stored in memory and resets when the backend restarts."
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300"
            >
              <Database className="h-3 w-3" />
              In-Memory (Resets on Restart)
            </span>
          )}
          <button
            type="button"
            onClick={refreshHistory}
            disabled={loading}
            aria-label="Refresh anomaly history"
            className="inline-flex items-center gap-1.5 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-neon-blue/50 hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3.5">
          <p className="text-[11px] text-slate-400">Total Detections</p>
          <p className="mt-1 text-xl font-bold text-white">
            {stats.totalDetections}
          </p>
        </div>
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3.5">
          <p className="text-[11px] text-slate-400">Normal Readings</p>
          <p className="mt-1 text-xl font-bold text-emerald-400">
            {stats.normalReadings}
          </p>
        </div>
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3.5">
          <p className="text-[11px] text-slate-400">Anomalies Detected</p>
          <p className="mt-1 text-xl font-bold text-rose-400">
            {stats.anomaliesDetected}
          </p>
        </div>
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3.5">
          <p className="text-[11px] text-slate-400">Anomaly Rate</p>
          <p className="mt-1 text-xl font-bold text-orange-400">
            {stats.anomalyPercentage.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Normal vs Anomaly distribution bar */}
      <div className="mt-4 rounded-xl border border-navy-700/70 bg-navy-900/50 p-3.5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-emerald-300">
            Normal {stats.normalPercentage.toFixed(1)}%
          </span>
          <span className="text-[11px] text-slate-400">
            Normal vs. Anomaly Distribution
          </span>
          <span className="font-medium text-rose-300">
            Anomaly {stats.anomalyPercentage.toFixed(1)}%
          </span>
        </div>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-navy-800">
          {stats.totalDetections > 0 && (
            <>
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${stats.normalPercentage}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-rose-500 transition-all duration-300"
                style={{ width: `${stats.anomalyPercentage}%` }}
              />
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { value: '', label: 'All' },
            { value: 'Normal', label: 'Normal' },
            { value: 'Anomaly', label: 'Anomaly' },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={() => setClassification(option.value)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                filters.classification === option.value
                  ? 'bg-neon-purple/25 text-white ring-1 ring-neon-purple/50'
                  : 'bg-navy-900 text-slate-400 hover:bg-navy-800 hover:text-slate-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="grid w-full grid-cols-1 gap-2 text-xs sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <label className="flex items-center gap-2 text-slate-400">
            <span className="w-9 shrink-0 sm:w-auto">From</span>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setDateRange(e.target.value, filters.endDate)}
              className="min-w-0 flex-1 rounded-lg border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-slate-200 focus:border-neon-blue/60 focus:outline-none sm:flex-none sm:py-1"
            />
          </label>
          <label className="flex items-center gap-2 text-slate-400">
            <span className="w-9 shrink-0 sm:w-auto">To</span>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setDateRange(filters.startDate, e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-slate-200 focus:border-neon-blue/60 focus:outline-none sm:flex-none sm:py-1"
            />
          </label>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-neon-purple/50 hover:text-white sm:py-1"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={refreshHistory}
            className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 font-medium text-rose-100 hover:bg-rose-500/30"
          >
            Retry
          </button>
        </div>
      )}

      {/* History table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy-700/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <th className="py-3 pr-3">Timestamp</th>
              <th className="px-3 py-3">Classification</th>
              <th className="px-3 py-3">Score</th>
              <th className="px-3 py-3">Download</th>
              <th className="px-3 py-3">Upload</th>
              <th className="px-3 py-3">Latency</th>
              <th className="px-3 py-3">Packet Loss</th>
              <th className="py-3 pl-3 text-right">Bandwidth</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-800/80">
            {loading && records.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                  <span className="inline-flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin text-neon-blue" />
                    Loading anomaly detection history...
                  </span>
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                  {hasActiveFilters
                    ? 'No detection records match the current filters.'
                    : 'No anomaly detections recorded yet. New readings will appear automatically.'}
                </td>
              </tr>
            ) : (
              records.map((record) => {
                const isAnomaly = record.anomaly_detected === true
                return (
                  <tr
                    key={record.id}
                    className="transition-colors hover:bg-navy-800/45"
                  >
                    <td className="py-2.5 pr-3 whitespace-nowrap text-slate-300">
                      {formatTimestamp(record.timestamp)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          isAnomaly
                            ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                            : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {record.classification}
                      </span>
                    </td>
                    <td
                      className={`px-3 py-2.5 font-mono font-medium ${
                        isAnomaly ? 'text-rose-300' : 'text-neon-blue'
                      }`}
                    >
                      {formatScore(record.anomaly_score)}
                    </td>
                    <td className="px-3 py-2.5 text-slate-200">
                      {record.download_speed} Mbps
                    </td>
                    <td className="px-3 py-2.5 text-slate-200">
                      {record.upload_speed} Mbps
                    </td>
                    <td className="px-3 py-2.5 text-slate-200">
                      {record.latency} ms
                    </td>
                    <td className="px-3 py-2.5 text-slate-200">
                      {record.packet_loss}%
                    </td>
                    <td className="py-2.5 pl-3 text-right text-slate-200">
                      {record.bandwidth_usage}%
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-navy-700/80 pt-3 text-xs text-slate-400">
          <span>
            Showing page <strong className="text-white">{pagination.page}</strong> of{' '}
            <strong className="text-white">{pagination.totalPages}</strong> (
            {pagination.total} record{pagination.total === 1 ? '' : 's'})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage(pagination.page - 1)}
              disabled={!pagination.hasPrevPage || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1 text-slate-200 hover:border-neon-blue/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => setPage(pagination.page + 1)}
              disabled={!pagination.hasNextPage || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1 text-slate-200 hover:border-neon-blue/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(AnomalyHistoryPanel)
