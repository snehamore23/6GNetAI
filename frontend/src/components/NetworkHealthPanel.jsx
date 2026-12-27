import { memo, useMemo } from 'react'
import { HeartPulse } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { HEALTH_SUBSYSTEMS } from '../data/simulatedData'

const STATUS_COLORS = {
  Optimal: 'text-emerald-400',
  Normal: 'text-neon-blue',
  Warning: 'text-amber-400',
  Critical: 'text-rose-400',
}

function NetworkHealthPanel({ healthScore = 92, networkStatus }) {
  const gaugeData = useMemo(
    () => [
      { name: 'Healthy', value: healthScore },
      { name: 'Remaining', value: Math.max(0, 100 - healthScore) },
    ],
    [healthScore],
  )

  const statusLabel =
    networkStatus ||
    (healthScore >= 90 ? 'Optimal' : healthScore >= 75 ? 'Healthy' : 'Degraded')
  const statusColor =
    STATUS_COLORS[statusLabel] ??
    (healthScore >= 90
      ? 'text-emerald-400'
      : healthScore >= 75
        ? 'text-neon-blue'
        : 'text-amber-400')

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
          <HeartPulse className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-white">
            Network Health Status
          </h2>
          <p className="text-xs text-slate-400">
            Composite score from simulated telemetry
          </p>
        </div>
      </div>

      {/* Radial score gauge */}
      <div className="relative mx-auto h-44 w-44">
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
              innerRadius={60}
              outerRadius={76}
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
          <span className="text-3xl font-bold text-white">{healthScore}%</span>
          <span className={`text-xs font-semibold ${statusColor}`}>
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Subsystem breakdown */}
      <div className="mt-4 space-y-3 border-t border-navy-700/80 pt-4">
        {HEALTH_SUBSYSTEMS.map((item) => {
          const barColor =
            item.value >= 95
              ? 'bg-emerald-400'
              : item.value >= 85
                ? 'bg-neon-blue'
                : 'bg-neon-purple'
          return (
            <div key={item.name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">{item.name}</span>
                <span className="text-slate-300">{item.value}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-navy-800">
                <div
                  className={`h-full rounded-full ${barColor}`}
                  style={{ width: `${item.value}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400">{item.detail}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default memo(NetworkHealthPanel)
