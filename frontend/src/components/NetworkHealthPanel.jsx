import { memo, useMemo } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  HeartPulse,
  Info,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'

const CATEGORY_STYLES = {
  Excellent: {
    text: 'text-emerald-400',
    badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  Good: {
    text: 'text-neon-blue',
    badge: 'border-neon-blue/40 bg-neon-blue/15 text-neon-blue',
  },
  Fair: {
    text: 'text-amber-400',
    badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  Poor: {
    text: 'text-rose-400',
    badge: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  },
}

const SEVERITY_STYLES = {
  critical: {
    icon: ShieldAlert,
    box: 'border-rose-500/35 bg-rose-500/10 text-rose-200',
    badge: 'bg-rose-500/20 text-rose-300',
  },
  warning: {
    icon: AlertTriangle,
    box: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
    badge: 'bg-amber-500/20 text-amber-300',
  },
  info: {
    icon: Info,
    box: 'border-neon-blue/30 bg-neon-blue/10 text-slate-200',
    badge: 'bg-neon-blue/20 text-neon-blue',
  },
}

const METRIC_LABELS = [
  { key: 'downloadSpeed', label: 'Download Speed', weight: '20%' },
  { key: 'uploadSpeed', label: 'Upload Speed', weight: '15%' },
  { key: 'latency', label: 'Latency', weight: '25%' },
  { key: 'packetLoss', label: 'Packet Loss', weight: '20%' },
  { key: 'bandwidthUsage', label: 'Bandwidth Usage', weight: '20%' },
]

function barColorClass(score) {
  if (score >= 90) return 'bg-emerald-400'
  if (score >= 75) return 'bg-neon-blue'
  if (score >= 50) return 'bg-amber-400'
  return 'bg-rose-400'
}

const DEFAULT_HEALTH_STATE = {
  health: null,
  loading: false,
  error: null,
  retryHealth: null,
}

function NetworkHealthPanel({ healthState = DEFAULT_HEALTH_STATE }) {
  const { health, loading, error, retryHealth } = healthState

  const score = typeof health?.healthScore === 'number' ? health.healthScore : 0
  const category = health?.healthCategory ?? null
  const metricScores = health?.metricScores ?? null
  const recommendations = health?.recommendations ?? []
  const anomalyDetected = health?.anomalyDetected ?? null

  const categoryStyle = category
    ? CATEGORY_STYLES[category] ?? CATEGORY_STYLES.Fair
    : null

  const gaugeData = useMemo(
    () => [
      { name: 'Healthy', value: score },
      { name: 'Remaining', value: Math.max(0, 100 - score) },
    ],
    [score],
  )

  return (
    <div className="card-surface rounded-2xl p-5">
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <HeartPulse className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white">
              Network Health Score
            </h2>
            <p className="text-xs text-slate-400">
              Weighted 0–100 score from backend metrics
            </p>
          </div>
        </div>

        {categoryStyle ? (
          <span
            className={`inline-flex shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryStyle.badge}`}
          >
            {category}
          </span>
        ) : loading ? (
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
            <RefreshCw className="h-3 w-3 animate-spin" />
            Scoring
          </span>
        ) : null}
      </div>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
          {retryHealth && (
            <button
              type="button"
              onClick={retryHealth}
              className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 font-medium text-rose-100 hover:bg-rose-500/30"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Fixed-height anomaly status slot prevents 5s polling from shifting sections below */}
      <div className="mb-3 flex h-12 items-center">
        {anomalyDetected === true ? (
          <div
            role="alert"
            className="flex w-full items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-[11px] leading-tight text-rose-200"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            <span>Anomaly confirmed by Isolation Forest ML service.</span>
          </div>
        ) : health && anomalyDetected === null ? (
          <p className="w-full rounded-lg border border-navy-700/80 bg-navy-900/60 px-3 py-2 text-[11px] leading-tight text-slate-400">
            AI anomaly check unavailable — score calculated from metrics only.
          </p>
        ) : (
          <p className="w-full rounded-lg border border-navy-700/60 bg-navy-900/40 px-3 py-2 text-[11px] leading-tight text-slate-400">
            {health
              ? 'No anomaly confirmed by Isolation Forest ML service.'
              : 'Checking Isolation Forest anomaly status...'}
          </p>
        )}
      </div>

      {/* Radial score gauge */}
      <div className="relative mx-auto h-40 w-40">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <defs>
              <linearGradient id="healthRingGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="55%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
            </defs>
            <Pie
              data={gaugeData}
              dataKey="value"
              innerRadius={56}
              outerRadius={72}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              cornerRadius={8}
              isAnimationActive={false}
            >
              <Cell fill="url(#healthRingGrad)" />
              <Cell fill="#141e42" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-white">
            {health ? score : loading ? '...' : '—'}
          </span>
          <span
            className={`text-xs font-semibold ${
              categoryStyle ? categoryStyle.text : 'text-slate-400'
            }`}
          >
            {category ?? (loading ? 'Loading' : 'Unavailable')}
          </span>
        </div>
      </div>

      {/* Per-metric score breakdown */}
      <div className="mt-4 space-y-2.5 border-t border-navy-700/80 pt-4">
        <p className="text-xs font-semibold text-slate-300">
          Metric Score Breakdown
        </p>
        {METRIC_LABELS.map(({ key, label, weight }) => {
          const val = metricScores && typeof metricScores[key] === 'number' ? metricScores[key] : null
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">
                  {label}{' '}
                  <span className="text-[10px] text-slate-500">({weight})</span>
                </span>
                <span className="font-medium text-white">
                  {val !== null ? `${val}/100` : '—'}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-navy-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    val !== null ? barColorClass(val) : 'bg-navy-700'
                  }`}
                  style={{ width: val !== null ? `${val}%` : '0%' }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Fixed-height scrollable recommendations keep panel height stable during polling */}
      <div className="mt-4 space-y-2 border-t border-navy-700/80 pt-4">
        <p className="text-xs font-semibold text-slate-300">
          Recommendations
        </p>
        <div className="h-48 space-y-2 overflow-y-auto pr-1">
          {recommendations.length > 0 ? (
            recommendations.map((rec) => {
              const style = SEVERITY_STYLES[rec.severity] ?? SEVERITY_STYLES.info
              const Icon = style.icon
              return (
                <div
                  key={rec.id}
                  className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${style.box}`}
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
                  <p>{rec.message}</p>
                </div>
              )
            })
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-navy-700/70 bg-navy-900/40 px-3 text-center text-[11px] text-slate-400">
              {loading
                ? 'Generating recommendations...'
                : 'No recommendations available.'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default memo(NetworkHealthPanel)
