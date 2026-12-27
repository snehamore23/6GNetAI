import { memo, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { ANOMALY_SUMMARY } from '../data/simulatedData'

const SEVERITY_STYLE = {
  critical: {
    icon: ShieldAlert,
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    border: 'border-l-rose-500',
    iconColor: 'text-rose-400',
  },
  warning: {
    icon: AlertTriangle,
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    border: 'border-l-amber-400',
    iconColor: 'text-amber-400',
  },
  info: {
    icon: Info,
    badge: 'bg-neon-blue/15 text-neon-blue border-neon-blue/35',
    border: 'border-l-neon-blue',
    iconColor: 'text-neon-blue',
  },
}

const ANOMALY_STATUS_STYLE = {
  Elevated: 'bg-rose-500/15 text-rose-300',
  Detected: 'bg-amber-500/15 text-amber-300',
  Monitoring: 'bg-neon-purple/15 text-purple-300',
  Clear: 'bg-emerald-500/15 text-emerald-300',
}

function AnomalyAlertsPanel({ alerts, onAcknowledge, onAcknowledgeAll }) {
  const [filter, setFilter] = useState('all')

  const filteredAlerts = useMemo(
    () =>
      alerts.filter((alert) => {
        if (filter === 'unread') return !alert.acknowledged
        if (filter === 'all') return true
        return alert.severity === filter
      }),
    [alerts, filter],
  )

  const unreadCount = useMemo(
    () => alerts.filter((a) => !a.acknowledged).length,
    [alerts],
  )

  return (
    <div className="space-y-5">
      {/* Anomaly detection summary strip */}
      <div className="card-surface rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neon-blue/15 text-neon-blue ring-1 ring-neon-blue/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Anomaly Detection
              </h2>
              <p className="text-xs text-slate-400">
                Simulated pattern scoring across monitored nodes
              </p>
            </div>
          </div>
          <span className="rounded-full border border-navy-700 bg-navy-900 px-2.5 py-1 text-[11px] font-medium text-slate-300">
            9 Events Analyzed
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ANOMALY_SUMMARY.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-300">
                  {item.label}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${ANOMALY_STATUS_STYLE[item.status]}`}
                >
                  {item.status}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl font-bold text-white">
                  {item.count}
                </span>
                <span className="text-[11px] text-slate-400">
                  Score {item.score.toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Alerts & notifications list */}
      <div className="card-surface rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Alerts &amp; Notifications
            </h2>
            <p className="text-xs text-slate-400">
              {unreadCount} unacknowledged alert{unreadCount === 1 ? '' : 's'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['all', 'unread', 'critical', 'warning'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                  filter === option
                    ? 'bg-neon-purple/25 text-white ring-1 ring-neon-purple/50'
                    : 'bg-navy-900 text-slate-400 hover:bg-navy-800 hover:text-slate-200'
                }`}
              >
                {option}
              </button>
            ))}

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onAcknowledgeAll}
                className="rounded-lg border border-neon-blue/35 bg-neon-blue/10 px-2.5 py-1 text-xs font-medium text-neon-blue hover:bg-neon-blue/20"
              >
                Mark all read
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="rounded-xl border border-navy-700/80 bg-navy-900/50 py-8 text-center text-sm text-slate-400">
              No alerts match the selected filter.
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const style = SEVERITY_STYLE[alert.severity] ?? SEVERITY_STYLE.info
              const Icon = style.icon
              return (
                <div
                  key={alert.id}
                  className={`rounded-xl border border-navy-700/80 border-l-4 ${style.border} bg-navy-900/70 p-4 transition-opacity ${
                    alert.acknowledged ? 'opacity-65' : 'opacity-100'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-white">
                            {alert.title}
                          </h3>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${style.badge}`}
                          >
                            {alert.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {alert.description}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                          <span>Node: {alert.node}</span>
                          <span>•</span>
                          <span>{alert.type}</span>
                          <span>•</span>
                          <span>{alert.time}</span>
                        </div>
                      </div>
                    </div>

                    {alert.acknowledged ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Acknowledged
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAcknowledge(alert.id)}
                        className="shrink-0 rounded-lg border border-navy-700 bg-navy-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-neon-blue/50 hover:text-white"
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

export default memo(AnomalyAlertsPanel)
