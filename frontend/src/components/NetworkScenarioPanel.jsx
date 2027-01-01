import { memo, useEffect, useState } from 'react'
import {
  Activity,
  AlertCircle,
  Flame,
  Gauge,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Timer,
  WifiOff,
} from 'lucide-react'

const SCENARIO_META = {
  normal: {
    icon: Activity,
    hint: 'DL 680–830 Mbps • Latency 12–19 ms • Loss < 1%',
    accentBorder: 'border-emerald-500/45 bg-emerald-500/10',
    iconClass: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/35',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  high_traffic: {
    icon: Gauge,
    hint: 'BW 82–89% • Latency 21–31 ms • Loss 1–2.3%',
    accentBorder: 'border-amber-500/45 bg-amber-500/10',
    iconClass: 'bg-amber-500/15 text-amber-400 ring-amber-500/35',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  critical_congestion: {
    icon: Flame,
    hint: 'BW 92–99% • Latency 42–72 ms • Loss 3.8–8.2%',
    accentBorder: 'border-rose-500/45 bg-rose-500/10',
    iconClass: 'bg-rose-500/15 text-rose-400 ring-rose-500/35',
    badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  },
  latency_spike: {
    icon: Timer,
    hint: 'Latency 55–115 ms • Moderate BW 62–78%',
    accentBorder: 'border-orange-500/45 bg-orange-500/10',
    iconClass: 'bg-orange-500/15 text-orange-400 ring-orange-500/35',
    badgeClass: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
  },
  packet_loss: {
    icon: WifiOff,
    hint: 'Packet Loss 4.5–12% • Moderate BW 64–79%',
    accentBorder: 'border-purple-500/45 bg-purple-500/10',
    iconClass: 'bg-neon-purple/15 text-neon-purple ring-neon-purple/35',
    badgeClass: 'border-neon-purple/40 bg-neon-purple/15 text-purple-300',
  },
}

function formatStartedTime(iso) {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleTimeString()
}

function NetworkScenarioPanel({ scenarioState }) {
  const {
    scenarios,
    activeScenario,
    isScenarioActive,
    startedAt,
    loading,
    actionLoading,
    error,
    start,
    reset,
  } = scenarioState

  const [selectedId, setSelectedId] = useState(activeScenario?.id ?? 'normal')

  // Sync selector when backend already has an active scenario on load
  useEffect(() => {
    if (activeScenario?.id) {
      setSelectedId(activeScenario.id)
    }
  }, [activeScenario?.id])

  const activeMeta = activeScenario ? SCENARIO_META[activeScenario.id] : null
  const isBusy = actionLoading !== null
  const startedLabel = formatStartedTime(startedAt)

  return (
    <div className="card-surface rounded-2xl p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neon-purple/15 text-neon-purple ring-1 ring-neon-purple/35">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Network Scenario Simulator
            </h2>
            <p className="text-xs text-slate-400">
              Inject simulated network conditions through the Express API so
              charts, ML prediction, and anomaly detection respond live (not real
              network traffic)
            </p>
          </div>
        </div>

        {/* Active scenario indicator */}
        {isScenarioActive && activeScenario && activeMeta ? (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${activeMeta.badgeClass}`}
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
            Active: {activeScenario.name}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-navy-700 bg-navy-900 px-3 py-1 text-xs font-medium text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-neon-blue" />
            {loading ? 'Loading state...' : 'Default Simulated Stream'}
          </span>
        )}
      </div>

      {/* Active status strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy-700/80 bg-navy-900/60 px-3.5 py-2.5 text-xs">
        <span className="text-slate-300">
          {isScenarioActive && activeScenario ? (
            <>
              Running simulated scenario{' '}
              <strong className="text-white">{activeScenario.name}</strong>
              {startedLabel ? ` (started ${startedLabel})` : ''}. Automatic
              polling, ML prediction, anomaly detection, and health scoring are
              using these scenario metrics.
            </>
          ) : (
            <>
              No fixed scenario active. The backend is generating varied
              simulated metrics automatically. Select a scenario below and click{' '}
              <strong className="text-slate-200">Start Simulation</strong>.
            </>
          )}
        </span>
      </div>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Scenario selection cards */}
      <div
        role="radiogroup"
        aria-label="Network simulation scenarios"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        {scenarios.map((scenario) => {
          const meta = SCENARIO_META[scenario.id] ?? SCENARIO_META.normal
          const Icon = meta.icon
          const isSelected = selectedId === scenario.id
          const isActive = isScenarioActive && activeScenario?.id === scenario.id

          return (
            <button
              key={scenario.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelectedId(scenario.id)}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                isSelected
                  ? `${meta.accentBorder} ring-1 ring-white/15`
                  : 'border-navy-700/80 bg-navy-900/55 hover:border-navy-600 hover:bg-navy-850'
              }`}
            >
              <div className="mb-2.5 flex w-full items-center justify-between gap-2">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ${meta.iconClass}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                {isActive && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${meta.badgeClass}`}
                  >
                    Live
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-white">{scenario.name}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                {scenario.description}
              </p>
              <p className="mt-2 font-mono text-[10px] text-slate-500">
                {meta.hint}
              </p>
            </button>
          )
        })}
      </div>

      {/* Action controls */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-navy-700/80 pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => start(selectedId)}
            disabled={isBusy || !selectedId}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-neon-blue/50 bg-gradient-to-r from-neon-blue/80 via-neon-indigo/80 to-neon-purple/80 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-neon-blue/20 transition-all hover:from-neon-blue hover:via-neon-indigo hover:to-neon-purple disabled:cursor-wait disabled:opacity-65"
          >
            {actionLoading === 'start' ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Starting...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>Start Simulation</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={reset}
            disabled={isBusy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-navy-700 bg-navy-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-neon-purple/50 hover:text-white disabled:cursor-wait disabled:opacity-50"
          >
            {actionLoading === 'reset' ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Resetting...</span>
              </>
            ) : (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Simulation</span>
              </>
            )}
          </button>
        </div>

        <span className="text-[11px] text-slate-500">
          In-memory simulation state • resets on backend restart
        </span>
      </div>
    </div>
  )
}

export default memo(NetworkScenarioPanel)
