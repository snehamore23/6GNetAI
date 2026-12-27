import { memo } from 'react'
import { Bell, Menu, Pause, Play, RefreshCw } from 'lucide-react'
import BackendStatusBadge from './BackendStatusBadge'

function Topbar({
  title,
  subtitle,
  isSimulating,
  onToggleSimulation,
  onManualTick,
  unreadAlerts,
  onOpenAlerts,
  onOpenMenu,
  lastUpdated,
  backendStatus,
  onRetryBackend,
}) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-navy-700/80 bg-navy-950/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="rounded-lg border border-navy-700 bg-navy-900 p-2 text-slate-300 hover:border-neon-blue/50 hover:text-white lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-white sm:text-xl">
            {title}
          </h1>
          <p className="hidden truncate text-xs text-slate-400 sm:block">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Backend connection status badge */}
        <BackendStatusBadge
          backendStatus={backendStatus}
          onRetry={onRetryBackend}
        />

        {/* Simulated data pill */}
        <span className="hidden items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300 md:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          Simulated Data
        </span>

        {/* Last updated time */}
        <span className="hidden text-xs text-slate-400 xl:inline">
          Updated {lastUpdated}
        </span>

        {/* Pause / Resume simulation */}
        <button
          type="button"
          onClick={onToggleSimulation}
          title={isSimulating ? 'Pause simulated stream' : 'Resume simulated stream'}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 ${
            isSimulating
              ? 'border-neon-blue/40 bg-neon-blue/10 text-neon-blue hover:bg-neon-blue/20'
              : 'border-navy-700 bg-navy-900 text-slate-300 hover:border-neon-purple/50 hover:text-white'
          }`}
        >
          {isSimulating ? (
            <>
              <Pause className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Live Sim</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Paused</span>
            </>
          )}
        </button>

        {/* Manual sample refresh */}
        <button
          type="button"
          onClick={onManualTick}
          aria-label="Generate next simulated sample"
          title="Generate next simulated sample"
          className="rounded-lg border border-navy-700 bg-navy-900 p-2 text-slate-300 transition-colors hover:border-neon-purple/50 hover:text-white"
        >
          <RefreshCw className="h-4 w-4" />
        </button>

        {/* Alerts shortcut */}
        <button
          type="button"
          onClick={onOpenAlerts}
          aria-label="View alerts"
          className="relative rounded-lg border border-navy-700 bg-navy-900 p-2 text-slate-300 transition-colors hover:border-neon-purple/50 hover:text-white"
        >
          <Bell className="h-4 w-4" />
          {unreadAlerts > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {unreadAlerts}
            </span>
          )}
        </button>
      </div>
    </header>
  )
}

export default memo(Topbar)
