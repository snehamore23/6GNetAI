import { memo, useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'

const SEVERITY_STYLE = {
  critical: {
    icon: ShieldAlert,
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    border: 'border-l-rose-500',
    iconColor: 'text-rose-400',
  },
  warning: {
    icon: AlertTriangle,
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    border: 'border-l-amber-400',
    iconColor: 'text-amber-400',
  },
  info: {
    icon: Info,
    badge: 'bg-neon-blue/15 text-neon-blue border-neon-blue/35',
    border: 'border-l-neon-blue',
    iconColor: 'text-neon-blue',
  },
}

const DEFAULT_ANOMALY_STATE = {
  result: null,
  loading: false,
  error: null,
  lastCheckedAt: null,
  retryDetection: null,
}

function formatScore(score) {
  if (typeof score !== 'number' || !Number.isFinite(score)) return '—'
  return `${score > 0 ? '+' : ''}${score.toFixed(4)}`
}

function AnomalyAlertsPanel({
  alerts,
  onAcknowledge,
  onAcknowledgeAll,
  anomalyState = DEFAULT_ANOMALY_STATE,
}) {
  const [filter, setFilter] = useState('all')

  const filteredAlerts = useMemo(
    () =>
      alerts.filter((alert) => {
        if (filter === 'unread') return !alert.acknowledged
        if (filter === 'all') return true
        return alert.severity === filter
      }),
    [alerts, filter],
  )

  const unreadCount = useMemo(
    () => alerts.filter((a) => !a.acknowledged).length,
    [alerts],
  )

  const { result, loading, error, lastCheckedAt, retryDetection } = anomalyState
  // Rely strictly on the boolean returned by the Isolation Forest backend API
  const isAnomaly = result?.anomaly_detected === true
  const hasResult = result !== null && typeof result?.anomaly_detected === 'boolean'
  const inputMetrics = result?.input ?? null

  return (
    <div className="space-y-5">
      {/* Live AI-based anomaly detection summary (Isolation Forest) */}
      <div className="card-surface rounded-2xl p-5">
        <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${
                hasResult && isAnomaly
                  ? 'bg-rose-500/15 text-rose-400 ring-rose-500/35'
                  : hasResult
                    ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/35'
                    : 'bg-neon-blue/15 text-neon-blue ring-neon-blue/30'
              }`}
            >
              {hasResult && isAnomaly ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-white">
                AI Anomaly Detection
              </h2>
              <p className="text-xs text-slate-400">
                Isolation Forest detection using simulated backend metrics
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start">
            {loading && hasResult && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <RefreshCw className="h-3 w-3 animate-spin text-neon-blue" />
                Checking...
              </span>
            )}

            {hasResult ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  isAnomaly
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isAnomaly ? 'bg-rose-400' : 'bg-emerald-400'
                  }`}
                />
                {result.classification}
              </span>
            ) : loading ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                <RefreshCw className="h-3 w-3 animate-spin" />
                Checking
              </span>
            ) : error ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
                <AlertCircle className="h-3.5 w-3.5" />
                Unavailable
              </span>
            ) : (
              <span className="rounded-full border border-navy-700 bg-navy-900 px-2.5 py-1 text-[11px] font-medium text-slate-400">
                Waiting for metrics
              </span>
            )}
          </div>
        </div>

        {/* Graceful error banner when anomaly API fails */}
        {error && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
            {retryDetection && (
              <button
                type="button"
                onClick={retryDetection}
                disabled={loading}
                className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 font-medium text-rose-100 transition-colors hover:bg-rose-500/30 disabled:opacity-60"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {/* Anomaly status cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3.5">
            <p className="text-[11px] text-slate-400">Classification</p>
            <p
              className={`mt-1 text-lg font-bold ${
                hasResult
                  ? isAnomaly
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                  : 'text-slate-400'
              }`}
            >
              {hasResult ? result.classification : loading ? '...' : '—'}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-500">
              Isolation Forest output
            </p>
          </div>

          <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3.5">
            <p className="text-[11px] text-slate-400">Anomaly Detected</p>
            <p
              className={`mt-1 text-lg font-bold ${
                hasResult
                  ? isAnomaly
                    ? 'text-orange-400'
                    : 'text-emerald-400'
                  : 'text-slate-400'
              }`}
            >
              {hasResult ? (isAnomaly ? 'Yes' : 'No') : loading ? '...' : '—'}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-500">
              {hasResult
                ? isAnomaly
                  ? 'Unusual pattern flagged'
                  : 'Within healthy baseline'
                : 'Awaiting API response'}
            </p>
          </div>

          <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3.5">
            <p className="text-[11px] text-slate-400">Anomaly Score</p>
            <p
              className={`mt-1 font-mono text-lg font-bold ${
                hasResult
                  ? isAnomaly
                    ? 'text-rose-400'
                    : 'text-neon-blue'
                  : 'text-slate-400'
              }`}
            >
              {hasResult ? formatScore(result.anomaly_score) : loading ? '...' : '—'}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-500">
              {'> 0'} Anomaly • {'≤ 0'} Normal
            </p>
          </div>

          <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3.5">
            <p className="text-[11px] text-slate-400">Latest Detection</p>
            <p className="mt-1 text-lg font-bold text-white">
              {lastCheckedAt ?? (loading ? '...' : '—')}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-500">
              Synced with backend API
            </p>
          </div>
        </div>

        {/* Network metrics evaluated by the anomaly detector */}
        {inputMetrics && (
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-navy-700/70 bg-navy-900/50 px-3.5 py-2.5 text-xs">
            <span className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              Evaluated Metrics (Sim)
            </span>
            <span className="text-slate-300">
              DL:{' '}
              <strong className="font-semibold text-white">
                {inputMetrics.download_speed} Mbps
              </strong>
            </span>
            <span className="text-slate-300">
              UL:{' '}
              <strong className="font-semibold text-white">
                {inputMetrics.upload_speed} Mbps
              </strong>
            </span>
            <span className="text-slate-300">
              Latency:{' '}
              <strong className="font-semibold text-white">
                {inputMetrics.latency} ms
              </strong>
            </span>
            <span className="text-slate-300">
              Loss:{' '}
              <strong className="font-semibold text-white">
                {inputMetrics.packet_loss}%
              </strong>
            </span>
            <span className="text-slate-300">
              BW:{' '}
              <strong className="font-semibold text-white">
                {inputMetrics.bandwidth_usage}%
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Alerts & notifications list */}
      <div className="card-surface rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Alerts &amp; Notifications
            </h2>
            <p className="text-xs text-slate-400">
              {unreadCount} unacknowledged alert{unreadCount === 1 ? '' : 's'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['all', 'unread', 'critical', 'warning'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                  filter === option
                    ? 'bg-neon-purple/25 text-white ring-1 ring-neon-purple/50'
                    : 'bg-navy-900 text-slate-400 hover:bg-navy-800 hover:text-slate-200'
                }`}
              >
                {option}
              </button>
            ))}

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onAcknowledgeAll}
                className="rounded-lg border border-neon-blue/35 bg-neon-blue/10 px-2.5 py-1 text-xs font-medium text-neon-blue hover:bg-neon-blue/20"
              >
                Mark all read
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="rounded-xl border border-navy-700/80 bg-navy-900/50 py-8 text-center text-sm text-slate-400">
              No alerts match the selected filter.
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const style = SEVERITY_STYLE[alert.severity] ?? SEVERITY_STYLE.info
              const Icon = style.icon
              return (
                <div
                  key={alert.id}
                  className={`rounded-xl border border-navy-700/80 border-l-4 ${style.border} bg-navy-900/70 p-4 transition-opacity ${
                    alert.acknowledged ? 'opacity-65' : 'opacity-100'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-white">
                            {alert.title}
                          </h3>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${style.badge}`}
                          >
                            {alert.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {alert.description}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                          <span>Node: {alert.node}</span>
                          <span>•</span>
                          <span>{alert.type}</span>
                          <span>•</span>
                          <span>{alert.time}</span>
                        </div>
                      </div>
                    </div>

                    {alert.acknowledged ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Acknowledged
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAcknowledge(alert.id)}
                        className="shrink-0 rounded-lg border border-navy-700 bg-navy-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-neon-blue/50 hover:text-white"
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

export default memo(AnomalyAlertsPanel)
