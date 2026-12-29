import { memo } from 'react'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

const CATEGORY_STYLES = {
  Excellent: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  Good: 'border-neon-blue/40 bg-neon-blue/15 text-neon-blue',
  Fair: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  Poor: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
}

const SEVERITY_STYLES = {
  Critical: {
    icon: ShieldAlert,
    box: 'border-rose-500/35 bg-rose-500/10 text-rose-200',
    badge: 'bg-rose-500/20 text-rose-300',
  },
  Warning: {
    icon: AlertTriangle,
    box: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
    badge: 'bg-amber-500/20 text-amber-300',
  },
  Info: {
    icon: Info,
    box: 'border-neon-blue/30 bg-neon-blue/10 text-slate-200',
    badge: 'bg-neon-blue/20 text-neon-blue',
  },
}

function formatTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString()
}

function SourcePill({ label, status }) {
  const isUp = status === 'available' || status === 'simulated-backend'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
        isUp
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isUp ? 'bg-emerald-400' : 'bg-amber-400'}`}
      />
      {label}: {status === 'simulated-backend' ? 'simulated' : status}
    </span>
  )
}

function NetworkInsightsPanel({ insightsState }) {
  const { insights, loading, error, refreshInsights } = insightsState

  return (
    <div className="space-y-6">
      {/* Header & overall summary */}
      <div className="card-surface rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple/25 to-neon-blue/25 text-neon-blue ring-1 ring-neon-purple/40">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-white">
                  Rule-Based Network Insights Assistant
                </h2>
                <span className="rounded-full border border-neon-purple/35 bg-neon-purple/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-purple-300 uppercase">
                  Rule-Based Analysis
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Deterministic analysis of backend metrics, health score, confirmed
                Isolation Forest anomalies, and history (not a generative LLM).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {insights?.timestamp && (
              <span className="text-[11px] text-slate-400">
                Updated {formatTime(insights.timestamp)}
              </span>
            )}
            <button
              type="button"
              onClick={refreshInsights}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-navy-700 bg-navy-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-neon-blue/50 hover:text-white disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Insights
            </button>
          </div>
        </div>

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={refreshInsights}
              className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1 font-medium text-rose-100 hover:bg-rose-500/30"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading state when no insights yet */}
        {loading && !insights && (
          <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-dashed border-navy-700/80 bg-navy-900/40 py-10 text-xs text-slate-400">
            <RefreshCw className="h-4 w-4 animate-spin text-neon-blue" />
            Generating rule-based network insights...
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && !insights && (
          <div className="mt-5 rounded-xl border border-dashed border-navy-700/80 bg-navy-900/40 py-10 text-center text-xs text-slate-400">
            No network insights are available yet. Click Refresh Insights to run an analysis.
          </div>
        )}

        {insights && (
          <div className="mt-5 space-y-4">
            {/* Summary banner */}
            <div className="flex flex-col gap-4 rounded-xl border border-navy-700/80 bg-navy-900/75 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-sm font-semibold text-white">
                  {insights.overallSummary}
                </p>
                <p className="text-xs leading-relaxed text-slate-300">
                  {insights.scoreExplanation}
                </p>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-navy-800 pt-3 sm:flex-col sm:items-end sm:gap-1.5 sm:border-t-0 sm:pt-0">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-white">
                    {insights.healthScore}
                  </span>
                  <span className="text-xs text-slate-400">/100</span>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    CATEGORY_STYLES[insights.healthCategory] ?? CATEGORY_STYLES.Fair
                  }`}
                >
                  {insights.healthCategory}
                </span>
              </div>
            </div>

            {/* Source availability indicators */}
            {insights.sources && (
              <div className="flex flex-wrap items-center gap-2">
                <SourcePill label="Metrics" status={insights.sources.metrics} />
                <SourcePill
                  label="Anomaly ML"
                  status={insights.sources.anomalyDetection}
                />
                <SourcePill
                  label="Analytics"
                  status={insights.sources.networkAnalytics}
                />
                <SourcePill
                  label="Anomaly History"
                  status={insights.sources.anomalyHistory}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {insights && (
        <>
          {/* Anomaly insight + Key observations */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="card-surface rounded-2xl p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {insights.anomalyInsights?.anomalyDetected === true ? (
                    <ShieldAlert className="h-5 w-5 text-rose-400" />
                  ) : insights.anomalyInsights?.anomalyDetected === false ? (
                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-amber-400" />
                  )}
                  <h3 className="text-sm font-semibold text-white">
                    Anomaly Insight
                  </h3>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                    SEVERITY_STYLES[insights.anomalyInsights?.severity]?.badge ??
                    SEVERITY_STYLES.Info.badge
                  }`}
                >
                  {insights.anomalyInsights?.severity ?? 'Info'}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">
                {insights.anomalyInsights?.summary}
              </p>

              {insights.anomalyInsights?.totalHistoricalAnomalies !== null && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3">
                    <p className="text-[11px] text-slate-400">
                      Historical Anomalies
                    </p>
                    <p className="mt-1 text-lg font-bold text-white">
                      {insights.anomalyInsights.totalHistoricalAnomalies}
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3">
                    <p className="text-[11px] text-slate-400">Anomaly Rate</p>
                    <p className="mt-1 text-lg font-bold text-orange-400">
                      {Number(insights.anomalyInsights.anomalyRate ?? 0).toFixed(1)}%
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="card-surface rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-neon-blue" />
                <h3 className="text-sm font-semibold text-white">
                  Key Observations
                </h3>
              </div>
              <ul className="space-y-2.5">
                {insights.keyObservations.map((obs, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-navy-700/70 bg-navy-900/60 px-3 py-2 text-xs text-slate-300"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-neon-blue" />
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Performance trends + Recommended actions */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="card-surface rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2">
                <Activity className="h-5 w-5 text-neon-purple" />
                <h3 className="text-sm font-semibold text-white">
                  Performance Insights &amp; Trends
                </h3>
              </div>

              {insights.performanceInsights.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No notable performance deviations detected.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {insights.performanceInsights.map((item) => {
                    const style = SEVERITY_STYLES[item.severity] ?? SEVERITY_STYLES.Info
                    const Icon = style.icon
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-3 text-xs ${style.box}`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                            {item.metric}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${style.badge}`}
                          >
                            {item.severity}
                          </span>
                        </div>
                        <p className="leading-relaxed">{item.message}</p>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="card-surface rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">
                  Recommended Actions
                </h3>
              </div>

              <div className="space-y-2.5">
                {insights.recommendations.map((rec) => {
                  const style = SEVERITY_STYLES[rec.severity] ?? SEVERITY_STYLES.Info
                  const Icon = style.icon
                  return (
                    <div
                      key={rec.id}
                      className={`rounded-xl border p-3 text-xs ${style.box}`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          {rec.category}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${style.badge}`}
                        >
                          {rec.severity}
                        </span>
                      </div>
                      <p className="leading-relaxed">{rec.message}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

export default memo(NetworkInsightsPanel)
