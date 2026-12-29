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
    <header className="sticky top-0 z-20 border-b border-navy-700/80 bg-navy-950/85 px-3 py-2.5 backdrop-blur-xl sm:px-6 sm:py-0">
      <div className="flex flex-col gap-2 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        {/* Row 1 (mobile): Menu, full readable page title, and alerts shortcut */}
        <div className="flex min-w-0 items-center justify-between gap-2.5 sm:flex-1 sm:justify-start sm:gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open navigation menu"
              className="shrink-0 rounded-lg border border-navy-700 bg-navy-900 p-2 text-slate-300 hover:border-neon-blue/50 hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-white sm:text-xl">
                {title}
              </h1>
              <p className="hidden truncate text-xs text-slate-400 sm:block">
                {subtitle}
              </p>
            </div>
          </div>

          {/* Mobile alerts button anchored on Row 1 */}
          <button
            type="button"
            onClick={onOpenAlerts}
            aria-label="View alerts"
            className="relative shrink-0 rounded-lg border border-navy-700 bg-navy-900 p-2 text-slate-300 transition-colors hover:border-neon-purple/50 hover:text-white sm:hidden"
          >
            <Bell className="h-4 w-4" />
            {unreadAlerts > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {unreadAlerts}
              </span>
            )}
          </button>
        </div>

        {/* Row 2 (mobile) / Right cluster (sm+): API status & stream controls */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-navy-800/70 pt-2 sm:justify-end sm:gap-2.5 sm:border-t-0 sm:pt-0 lg:gap-3">
          {/* Backend connection status badge */}
          <BackendStatusBadge
            backendStatus={backendStatus}
            onRetry={onRetryBackend}
          />

          {/* Simulated data pill (shown on lg+; banner covers < lg) */}
          <span className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300 lg:inline-flex">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
            Simulated Data
          </span>

          {/* Last updated time */}
          <span className="hidden shrink-0 whitespace-nowrap text-xs text-slate-400 xl:inline">
            Updated {lastUpdated}
          </span>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5 lg:gap-3">
            {/* Pause / Resume simulation */}
            <button
              type="button"
              onClick={onToggleSimulation}
              title={isSimulating ? 'Pause simulated stream' : 'Resume simulated stream'}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 ${
                isSimulating
                  ? 'border-neon-blue/40 bg-neon-blue/10 text-neon-blue hover:bg-neon-blue/20'
                  : 'border-navy-700 bg-navy-900 text-slate-300 hover:border-neon-purple/50 hover:text-white'
              }`}
            >
              {isSimulating ? (
                <>
                  <Pause className="h-3.5 w-3.5 shrink-0" />
                  <span>Live Sim</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 shrink-0" />
                  <span>Paused</span>
                </>
              )}
            </button>

            {/* Manual sample refresh */}
            <button
              type="button"
              onClick={onManualTick}
              aria-label="Generate next simulated sample"
              title="Generate next simulated sample"
              className="shrink-0 rounded-lg border border-navy-700 bg-navy-900 p-2 text-slate-300 transition-colors hover:border-neon-purple/50 hover:text-white"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            {/* Desktop/tablet alerts shortcut */}
            <button
              type="button"
              onClick={onOpenAlerts}
              aria-label="View alerts"
              className="relative hidden shrink-0 rounded-lg border border-navy-700 bg-navy-900 p-2 text-slate-300 transition-colors hover:border-neon-purple/50 hover:text-white sm:inline-flex"
            >
              <Bell className="h-4 w-4" />
              {unreadAlerts > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadAlerts}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

export default memo(Topbar)
