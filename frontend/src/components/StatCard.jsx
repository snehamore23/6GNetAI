import { memo } from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

const ACCENT_STYLES = {
  blue: {
    iconBg: 'bg-neon-blue/15 text-neon-blue ring-neon-blue/30',
    hoverBorder: 'hover:border-neon-blue/50',
    glow: 'from-neon-blue/15',
  },
  purple: {
    iconBg: 'bg-neon-purple/15 text-neon-purple ring-neon-purple/30',
    hoverBorder: 'hover:border-neon-purple/50',
    glow: 'from-neon-purple/15',
  },
  cyan: {
    iconBg: 'bg-neon-cyan/15 text-neon-cyan ring-neon-cyan/30',
    hoverBorder: 'hover:border-neon-cyan/50',
    glow: 'from-neon-cyan/15',
  },
  emerald: {
    iconBg: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
    hoverBorder: 'hover:border-emerald-500/50',
    glow: 'from-emerald-500/15',
  },
  amber: {
    iconBg: 'bg-amber-500/15 text-amber-400 ring-amber-500/30',
    hoverBorder: 'hover:border-amber-500/50',
    glow: 'from-amber-500/15',
  },
  indigo: {
    iconBg: 'bg-neon-indigo/20 text-indigo-300 ring-neon-indigo/35',
    hoverBorder: 'hover:border-neon-indigo/55',
    glow: 'from-neon-indigo/15',
  },
}

function StatCard({
  label,
  value,
  unit,
  trend,
  trendPositive = true,
  subtitle,
  icon: Icon,
  accent = 'blue',
}) {
  const style = ACCENT_STYLES[accent] ?? ACCENT_STYLES.blue

  return (
    <div
      className={`card-surface relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-4 transition-all duration-200 sm:p-5 2xl:p-4 ${style.hoverBorder}`}
    >
      {/* Subtle corner accent */}
      <div
        className={`pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-gradient-to-br ${style.glow} to-transparent blur-xl`}
      />

      <div className="relative flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase sm:text-xs">
            {label}
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
            <span className="text-2xl font-bold tracking-tight text-white">
              {value}
            </span>
            {unit && (
              <span className="text-xs font-medium text-slate-400">{unit}</span>
            )}
          </div>
        </div>

        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 sm:h-10 sm:w-10 ${style.iconBg}`}
        >
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-xs">
        <span className="min-w-0 text-slate-400">{subtitle}</span>
        {trend && (
          <span
            className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 font-medium ${
              trendPositive
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-rose-500/15 text-rose-300'
            }`}
          >
            {trendPositive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {trend}
          </span>
        )}
      </div>
    </div>
  )
}

export default memo(StatCard)
