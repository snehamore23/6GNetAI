import { BrainCircuit, Sparkles } from 'lucide-react'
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
import { CONGESTION_FACTORS, CONGESTION_FORECAST } from '../data/simulatedData'

const FACTOR_COLORS = {
  purple: 'bg-gradient-to-r from-neon-indigo to-neon-purple',
  blue: 'bg-gradient-to-r from-blue-500 to-neon-blue',
  cyan: 'bg-gradient-to-r from-neon-blue to-neon-cyan',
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

function CongestionPanel({ currentBandwidth = 69 }) {
  const peakPredicted = 84
  const riskLevel =
    peakPredicted >= 80 ? 'High' : peakPredicted >= 65 ? 'Moderate' : 'Low'

  const riskBadgeClass =
    riskLevel === 'High'
      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
      : riskLevel === 'Moderate'
        ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neon-purple/15 text-neon-purple ring-1 ring-neon-purple/35">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              AI Congestion Prediction
            </h2>
            <p className="text-xs text-slate-400">
              Simulated 30-minute forecast (ML service connects in Phase 6)
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${riskBadgeClass}`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {riskLevel} Risk
        </span>
      </div>

      {/* Summary metrics */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3">
          <p className="text-[11px] text-slate-400">Current Load</p>
          <p className="mt-1 text-lg font-bold text-neon-blue">
            {currentBandwidth}%
          </p>
        </div>
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3">
          <p className="text-[11px] text-slate-400">Predicted Peak</p>
          <p className="mt-1 text-lg font-bold text-neon-purple">
            {peakPredicted}%
          </p>
        </div>
        <div className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3">
          <p className="text-[11px] text-slate-400">Model Confidence</p>
          <p className="mt-1 text-lg font-bold text-emerald-400">91%</p>
        </div>
      </div>

      {/* Forecast chart */}
      <div className="mt-5 h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={CONGESTION_FORECAST}
            margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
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
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: '#1f2d5c' }}
            />
            <YAxis
              domain={[40, 100]}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<ForecastTooltip />} />
            <ReferenceLine
              y={80}
              stroke="#fb7185"
              strokeDasharray="5 4"
              label={{
                value: 'Threshold 80%',
                position: 'insideTopRight',
                fill: '#fda4af',
                fontSize: 10,
              }}
            />
            <Area
              type="monotone"
              dataKey="actual"
              name="Actual (Sim)"
              stroke="#38bdf8"
              strokeWidth={2.2}
              fill="url(#actualLoadGrad)"
              connectNulls={false}
            />
            <Area
              type="monotone"
              dataKey="predicted"
              name="Predicted"
              stroke="#a855f7"
              strokeWidth={2.2}
              strokeDasharray="6 4"
              fill="url(#predLoadGrad)"
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Contributing factors */}
      <div className="mt-5 space-y-3 border-t border-navy-700/80 pt-4">
        <p className="text-xs font-semibold text-slate-300">
          Key Contributing Factors
        </p>
        {CONGESTION_FACTORS.map((factor) => (
          <div key={factor.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">{factor.label}</span>
              <span className="font-medium text-slate-200">{factor.score}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-navy-800">
              <div
                className={`h-full rounded-full ${FACTOR_COLORS[factor.accent]}`}
                style={{ width: `${factor.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default CongestionPanel
