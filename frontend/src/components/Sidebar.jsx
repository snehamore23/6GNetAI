import { memo } from 'react'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  Cpu,
  HeartPulse,
  LayoutDashboard,
  Radio,
  Sparkles,
  X,
} from 'lucide-react'

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'performance', label: 'Performance', icon: Activity },
  { id: 'analytics', label: 'Network Analytics', icon: BarChart3 },
  { id: 'devices', label: 'Devices', icon: Cpu },
  { id: 'predictions', label: 'AI Predictions', icon: BrainCircuit },
  { id: 'insights', label: 'AI Insights', icon: Sparkles },
  { id: 'alerts', label: 'Anomalies & Alerts', icon: AlertTriangle },
  { id: 'health', label: 'Network Health', icon: HeartPulse },
]

function Sidebar({ activeTab, onSelectTab, unreadAlerts, isOpen, onClose }) {
  const handleSelect = (id) => {
    onSelectTab(id)
    onClose()
  }

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col border-r border-navy-700/80 bg-navy-900/95 backdrop-blur-xl transition-transform duration-200 lg:static lg:max-w-none lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-navy-700/80 px-4 sm:h-16 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-neon-blue via-neon-indigo to-neon-purple shadow-lg shadow-neon-purple/25">
              <Radio className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight text-white">
                6GNetAI
              </p>
              <p className="text-[11px] font-medium text-neon-blue/90">
                Network AI Console
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3 sm:space-y-1.5 sm:py-5">
          <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase sm:mb-2">
            Monitoring
          </p>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`group flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all sm:py-2.5 ${
                  isActive
                    ? 'border border-neon-purple/40 bg-gradient-to-r from-neon-purple/20 via-neon-indigo/15 to-neon-blue/10 text-white shadow-sm shadow-neon-purple/15'
                    : 'border border-transparent text-slate-300 hover:bg-navy-800/80 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      isActive
                        ? 'text-neon-blue'
                        : 'text-slate-400 group-hover:text-neon-blue'
                    }`}
                  />
                  <span>{label}</span>
                </span>
                {id === 'alerts' && unreadAlerts > 0 && (
                  <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300 ring-1 ring-rose-500/40">
                    {unreadAlerts}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Bottom environment card */}
        <div className="shrink-0 border-t border-navy-700/80 p-3 sm:p-4">
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
              Simulation Mode Active
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-amber-200/80">
              Displaying synthetic telemetry only. Backend and ML services will
              connect in later phases.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}

export default memo(Sidebar)
