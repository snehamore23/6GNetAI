import { memo } from 'react'
import { RefreshCw } from 'lucide-react'

const STATUS_STYLES = {
  connected: {
    label: 'Connected',
    pill: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20',
    dot: 'bg-emerald-400',
  },
  disconnected: {
    label: 'Disconnected',
    pill: 'border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20',
    dot: 'bg-rose-400',
  },
  checking: {
    label: 'Checking',
    pill: 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20',
    dot: 'bg-amber-400 animate-pulse',
  },
}

function BackendStatusBadge({ backendStatus, onRetry }) {
  const { status, data, error, lastChecked } = backendStatus
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.checking

  const tooltip =
    status === 'connected'
      ? `Backend connected (${data?.service || 'API'} • ${data?.environment || 'unknown'} • checked ${lastChecked}). Click to re-check.`
      : status === 'disconnected'
        ? `${error || 'Backend unreachable'}. Click to retry.`
        : 'Checking backend connection...'

  return (
    <button
      type="button"
      onClick={onRetry}
      disabled={status === 'checking'}
      title={tooltip}
      aria-label={`Backend status: ${style.label}`}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-wait sm:px-3 ${style.pill}`}
    >
      {status === 'checking' ? (
        <RefreshCw className="h-3 w-3 animate-spin" />
      ) : (
        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      )}
      <span className="hidden sm:inline">API:</span>
      <span>{style.label}</span>
    </button>
  )
}

export default memo(BackendStatusBadge)
