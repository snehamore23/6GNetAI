import { memo } from 'react'
import { AlertCircle, BrainCircuit, RefreshCw, Sparkles } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CONGESTION_FORECAST } from '../data/simulatedData'

const PROBABILITY_ORDER = ['Optimal', 'Normal', 'Warning', 'Critical']
const FORECAST_MARGIN = { top: 10, right: 8, left: -18, bottom: 0 }
const FORECAST_TICK = { fill: '#94a3b8', fontSize: 11 }
const FORECAST_AXIS_LINE = { stroke: '#1f2d5c' }
const FORECAST_DOMAIN = [40, 100]
const THRESHOLD_LABEL = {
  value: 'Threshold 80%',
  position: 'insideTopRight',
  fill: '#fda4af',
  fontSize: 10,
}

const STATUS_STYLES = {
  Optimal: {
    badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    text: 'text-emerald-400',
    bar: 'bg-gradient-to-r from-emerald-500 to-emerald-400',
  },
  Normal: {
    badge: 'border-neon-blue/40 bg-neon-blue/15 text-neon-blue',
    text: 'text-neon-blue',
    bar: 'bg-gradient-to-r from-blue-500 to-neon-blue',
  },
  Warning: {
    badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    text: 'text-amber-400',
    bar: 'bg-gradient-to-r from-amber-500 to-orange-400',
  },
  Critical: {
    badge: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    text: 'text-rose-400',
    bar: 'bg-gradient-to-r from-rose-500 to-rose-400',
  },
}

function ForecastTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-navy-700 bg-navy-900/95 px-3 py-2 text-xs shadow-xl">
      <p className="mb-1 font-semibold text-white">{label}</p>
      {payload
        .filter((item) => item.value !== null && item.value !== undefined)
        .map((item) => (
          <div
            key={item.dataKey}
            className="flex items-center justify-between gap-4 text-slate-300"
          >
            <span>{item.name}</span>
            <span className="font-semibold text-white">{item.value}%</span>
          </div>
        ))}
    </div>
  )
}

function CongestionPanel({
  currentBandwidth = null,
  predictionState = {
    prediction: null,
    loading: false,
    error: null,
    lastPredictedAt: null,
    retryPrediction: null,
  },
}) {
  const { prediction, loading, error, lastPredictedAt, retryPrediction } =
    predictionState

  const predictedStatus = prediction?.network_status ?? null
  const confidence =
    typeof prediction?.confidence === 'number' ? prediction.confidence : null
  const probabilities = prediction?.probabilities ?? null
  const statusStyle = predictedStatus
    ? STATUS_STYLES[predictedStatus] ?? STATUS_STYLES.Normal
    : null

  return (
    <div className="card-surface rounded-2xl p-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neon-purple/15 text-neon-purple ring-1 ring-neon-purple/35">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white">
              AI Congestion Prediction
            </h2>
            <p className="text-xs text-slate-400">
              ML prediction (Logistic Regression) using simulated backend metrics
            </p>
          </div>
        </div>

        <div className="shrink-0 self-start">
        {statusStyle ? (
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle.badge}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {predictedStatus}
          </span>
        ) : loading ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
            <RefreshCw className="h-3 w-3 animate-spin" />
            Predicting
          </span>
        ) : error ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
            <AlertCircle className="h-3.5 w-3.5" />
            ML Unavailable
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-navy-700 bg-navy-900 px-3 py-1 text-xs font-medium text-slate-400">
            Waiting for metrics
          </span>
        )}
        </div>
      </div>

      {/* ML error notice (graceful fallback without hiding dashboard) */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
          {retryPrediction && (
            <button
              type="button"
              onClick={retryPrediction}
              disabled={loading}
              className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 font-medium text-rose-100 transition-colors hover:bg-rose-500/30 disabled:opacity-60"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Summary metrics: actual ML prediction vs simulated input load */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3">
          <p className="text-[11px] text-slate-400">Predicted Status (ML)</p>
          <p
            className={`mt-1 text-lg font-bold ${
              statusStyle ? statusStyle.text : 'text-slate-400'
            }`}
          >
            {predictedStatus ?? (loading ? '...' : '—')}
          </p>
        </div>
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3">
          <p className="text-[11px] text-slate-400">Model Confidence</p>
          <p className="mt-1 text-lg font-bold text-neon-purple">
            {confidence !== null ? `${confidence.toFixed(2)}%` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3">
          <p className="text-[11px] text-slate-400">Current Load (Sim)</p>
          <p className="mt-1 text-lg font-bold text-neon-blue">
            {typeof currentBandwidth === 'number'
              ? `${currentBandwidth.toFixed(1)}%`
              : '—'}
          </p>
        </div>
      </div>

      {/* Class probabilities from FastAPI predict_proba() */}
      <div className="mt-5 space-y-2.5 rounded-xl border border-navy-700/80 bg-navy-900/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-200">
            Class Probabilities
          </p>
          <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
            {loading && (
              <>
                <RefreshCw className="h-3 w-3 animate-spin text-neon-blue" />
                <span>Updating prediction...</span>
              </>
            )}
            {!loading && lastPredictedAt && (
              <span>Last prediction: {lastPredictedAt}</span>
            )}
            {!loading && !lastPredictedAt && !error && (
              <span>Waiting for ML response</span>
            )}
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          {PROBABILITY_ORDER.map((label) => {
            const value =
              probabilities && typeof probabilities[label] === 'number'
                ? probabilities[label]
                : null
            const isSelected = label === predictedStatus
            const style = STATUS_STYLES[label]

            return (
              <div key={label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={
                      isSelected
                        ? `font-semibold ${style.text}`
                        : 'text-slate-400'
                    }
                  >
                    {label}
                    {isSelected ? ' • Predicted' : ''}
                  </span>
                  <span
                    className={
                      isSelected
                        ? 'font-semibold text-white'
                        : 'font-medium text-slate-300'
                    }
                  >
                    {value !== null ? `${value.toFixed(2)}%` : '—'}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-navy-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${style.bar} ${
                      isSelected ? 'opacity-100' : 'opacity-65'
                    }`}
                    style={{
                      width: value !== null ? `${Math.min(100, Math.max(0, value))}%` : '0%',
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Existing 30-minute simulated forecast preview */}
      <div className="mt-5 border-t border-navy-700/80 pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-300">
            Simulated Load Forecast Preview
          </p>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
            Simulated Trend
          </span>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={CONGESTION_FORECAST}
              margin={FORECAST_MARGIN}
            >
              <defs>
                <linearGradient id="actualLoadGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="predLoadGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a855f7" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2d5c" />
              <XAxis
                dataKey="horizon"
                tick={FORECAST_TICK}
                tickLine={false}
                axisLine={FORECAST_AXIS_LINE}
              />
              <YAxis
                domain={FORECAST_DOMAIN}
                tick={FORECAST_TICK}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<ForecastTooltip />} />
              <ReferenceLine
                y={80}
                stroke="#fb7185"
                strokeDasharray="5 4"
                label={THRESHOLD_LABEL}
              />
              <Area
                type="monotone"
                dataKey="actual"
                name="Actual (Sim)"
                stroke="#38bdf8"
                strokeWidth={2.2}
                fill="url(#actualLoadGrad)"
                connectNulls={false}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="predicted"
                name="Forecast (Sim)"
                stroke="#a855f7"
                strokeWidth={2.2}
                strokeDasharray="6 4"
                fill="url(#predLoadGrad)"
                connectNulls={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

export default memo(CongestionPanel)
