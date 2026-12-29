import { memo, useMemo } from 'react'
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronLeft,
  ChevronRight,
  Database,
  Gauge,
  PieChart as PieChartIcon,
  RefreshCw,
  ShieldAlert,
  Timer,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  BandwidthChart,
  LatencyChart,
  ThroughputChart,
} from './NetworkCharts'
import StatCard from './StatCard'

const CHART_MARGIN = { top: 8, right: 8, left: -16, bottom: 0 }
const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 }
const AXIS_LINE = { stroke: '#1f2d5c' }

const STATUS_META = [
  { key: 'Optimal', color: '#34d399', badge: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300' },
  { key: 'Normal', color: '#38bdf8', badge: 'border-neon-blue/35 bg-neon-blue/15 text-neon-blue' },
  { key: 'Warning', color: '#fbbf24', badge: 'border-amber-500/35 bg-amber-500/15 text-amber-300' },
  { key: 'Critical', color: '#fb7185', badge: 'border-rose-500/35 bg-rose-500/15 text-rose-300' },
]

const STATUS_BADGE_MAP = Object.fromEntries(STATUS_META.map((s) => [s.key, s.badge]))

function formatTimestamp(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString()
}

function LossTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-navy-700 bg-navy-900/95 px-3 py-2 text-xs shadow-xl">
      <p className="mb-1 font-semibold text-slate-200">{label}</p>
      <p className="font-semibold text-orange-300">
        Packet Loss: {payload[0].value}%
      </p>
    </div>
  )
}

function StatusTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const entry = payload[0]
  return (
    <div className="rounded-xl border border-navy-700 bg-navy-900/95 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-white">{entry.name}</p>
      <p className="text-slate-300">
        {entry.value} reading{entry.value === 1 ? '' : 's'} ({entry.payload.percent}%)
      </p>
    </div>
  )
}

function NetworkAnalyticsPanel({ analyticsState }) {
  const {
    records,
    trendData,
    pagination,
    analytics,
    temporary,
    loading,
    error,
    filters,
    setStatus,
    setPage,
    setDateRange,
    clearFilters,
    refreshAnalytics,
  } = analyticsState

  const { averages, totalReadings, statusDistribution, statusPercentages } = analytics

  const distributionData = useMemo(
    () =>
      STATUS_META.map((item) => ({
        name: item.key,
        value: statusDistribution[item.key] ?? 0,
        percent: statusPercentages[item.key] ?? 0,
        color: item.color,
      })).filter((entry) => entry.value > 0),
    [statusDistribution, statusPercentages],
  )

  const hasActiveFilters =
    Boolean(filters.status) || Boolean(filters.startDate) || Boolean(filters.endDate)

  return (
    <div className="space-y-6">
      {/* Header & filter bar */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          {temporary && (
            <span
              title="Network metrics history is stored in memory and resets when the backend restarts."
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300"
            >
              <Database className="h-3.5 w-3.5" />
              In-Memory History (Resets on Restart)
            </span>
          )}
          <span className="text-xs text-slate-400">
            <strong className="text-white">{totalReadings}</strong> simulated reading
            {totalReadings === 1 ? '' : 's'} recorded
          </span>
        </div>

        <div className="grid w-full grid-cols-1 gap-2 text-xs sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <label className="flex items-center gap-2 text-slate-400">
            <span className="w-9 shrink-0 sm:w-auto">From</span>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setDateRange(e.target.value, filters.endDate)}
              className="min-w-0 flex-1 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-neon-blue/60 focus:outline-none sm:flex-none"
            />
          </label>
          <label className="flex items-center gap-2 text-slate-400">
            <span className="w-9 shrink-0 sm:w-auto">To</span>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setDateRange(filters.startDate, e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-neon-blue/60 focus:outline-none sm:flex-none"
            />
          </label>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-neon-purple/50 hover:text-white"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={refreshAnalytics}
              disabled={loading}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-navy-700 bg-navy-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-neon-blue/50 hover:text-white disabled:opacity-60 sm:flex-none"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={refreshAnalytics}
            className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1 font-medium text-rose-100 hover:bg-rose-500/30"
          >
            Retry
          </button>
        </div>
      )}

      {/* Average performance KPI cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Avg Download"
          value={totalReadings ? averages.downloadSpeed.toFixed(1) : '—'}
          unit={totalReadings ? 'Mbps' : undefined}
          subtitle="Historical mean (sim)"
          icon={ArrowDownCircle}
          accent="blue"
        />
        <StatCard
          label="Avg Upload"
          value={totalReadings ? averages.uploadSpeed.toFixed(1) : '—'}
          unit={totalReadings ? 'Mbps' : undefined}
          subtitle="Historical mean (sim)"
          icon={ArrowUpCircle}
          accent="purple"
        />
        <StatCard
          label="Avg Latency"
          value={totalReadings ? averages.latency.toFixed(1) : '—'}
          unit={totalReadings ? 'ms' : undefined}
          subtitle="Round-trip mean (sim)"
          icon={Timer}
          accent="cyan"
        />
        <StatCard
          label="Avg Packet Loss"
          value={totalReadings ? averages.packetLoss.toFixed(2) : '—'}
          unit={totalReadings ? '%' : undefined}
          subtitle="Packet loss mean (sim)"
          icon={ShieldAlert}
          accent="amber"
        />
        <div className="sm:col-span-2 xl:col-span-1">
          <StatCard
            label="Avg Bandwidth"
            value={totalReadings ? averages.bandwidthUsage.toFixed(1) : '—'}
            unit={totalReadings ? '%' : undefined}
            subtitle="Capacity utilization mean"
            icon={Gauge}
            accent="indigo"
          />
        </div>
      </section>

      {/* Speed trends & Status distribution */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ThroughputChart data={trendData} loading={loading} error={error} />
        </div>

        <div className="card-surface rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neon-indigo/20 text-indigo-300 ring-1 ring-neon-indigo/35">
              <PieChartIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Status Distribution
              </h2>
              <p className="text-xs text-slate-400">
                Share of recorded network conditions
              </p>
            </div>
          </div>

          {distributionData.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-navy-700/80 bg-navy-900/40 text-xs text-slate-400">
              {loading ? 'Loading distribution...' : 'No readings recorded yet.'}
            </div>
          ) : (
            <div className="mx-auto h-44 w-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={72}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {distributionData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<StatusTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="mt-4 space-y-2 border-t border-navy-700/80 pt-3">
            {STATUS_META.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-2 text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.key}
                </span>
                <span className="font-medium text-white">
                  {statusDistribution[item.key] ?? 0} (
                  {(statusPercentages[item.key] ?? 0).toFixed(1)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latency, Packet Loss, and Bandwidth trends */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <LatencyChart data={trendData} loading={loading} error={error} />
        <div className="card-surface rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                Packet Loss Trend
              </h2>
              <p className="text-xs text-slate-400">
                Historical simulated packet loss (%)
              </p>
            </div>
          </div>

          {trendData.length === 0 ? (
            <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-navy-700/80 bg-navy-900/40 text-xs text-slate-400">
              {loading ? 'Loading packet loss trend...' : 'No telemetry samples yet.'}
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={CHART_MARGIN}>
                  <defs>
                    <linearGradient id="lossGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fb923c" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#fb923c" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2d5c" />
                  <XAxis
                    dataKey="time"
                    tick={AXIS_TICK}
                    tickLine={false}
                    axisLine={AXIS_LINE}
                    minTickGap={24}
                  />
                  <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} />
                  <Tooltip content={<LossTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="packetLoss"
                    name="Packet Loss"
                    stroke="#fb923c"
                    strokeWidth={2.2}
                    fill="url(#lossGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <BandwidthChart data={trendData} loading={loading} error={error} />
      </section>

      {/* Historical metrics table with pagination & status filter */}
      <section className="card-surface rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Historical Network Metrics
            </h2>
            <p className="text-xs text-slate-400">
              Paginated simulated readings recorded by the backend
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['', 'Optimal', 'Normal', 'Warning', 'Critical'].map((value) => (
              <button
                key={value || 'All'}
                type="button"
                onClick={() => setStatus(value)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  filters.status === value
                    ? 'bg-neon-purple/25 text-white ring-1 ring-neon-purple/50'
                    : 'bg-navy-900 text-slate-400 hover:bg-navy-800 hover:text-slate-200'
                }`}
              >
                {value || 'All'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy-700/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <th className="py-3 pr-3">Timestamp</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Download</th>
                <th className="px-3 py-3">Upload</th>
                <th className="px-3 py-3">Latency</th>
                <th className="px-3 py-3">Packet Loss</th>
                <th className="py-3 pl-3 text-right">Bandwidth</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800/80">
              {loading && records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                    <span className="inline-flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-neon-blue" />
                      Loading historical network metrics...
                    </span>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                    {hasActiveFilters
                      ? 'No network metric records match the selected filters.'
                      : 'No historical metrics recorded yet.'}
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr
                    key={record.id}
                    className="transition-colors hover:bg-navy-800/45"
                  >
                    <td className="py-2.5 pr-3 whitespace-nowrap text-slate-300">
                      {formatTimestamp(record.timestamp)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          STATUS_BADGE_MAP[record.networkStatus] ?? STATUS_BADGE_MAP.Normal
                        }`}
                      >
                        {record.networkStatus}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-200">
                      {record.downloadSpeed} Mbps
                    </td>
                    <td className="px-3 py-2.5 text-slate-200">
                      {record.uploadSpeed} Mbps
                    </td>
                    <td className="px-3 py-2.5 text-slate-200">
                      {record.latency} ms
                    </td>
                    <td className="px-3 py-2.5 text-slate-200">
                      {record.packetLoss}%
                    </td>
                    <td className="py-2.5 pl-3 text-right text-slate-200">
                      {record.bandwidthUsage}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.total > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-navy-700/80 pt-3 text-xs text-slate-400">
            <span>
              Showing page <strong className="text-white">{pagination.page}</strong> of{' '}
              <strong className="text-white">{pagination.totalPages}</strong> (
              {pagination.total} reading{pagination.total === 1 ? '' : 's'})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage(pagination.page - 1)}
                disabled={!pagination.hasPrevPage || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1 text-slate-200 hover:border-neon-blue/50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => setPage(pagination.page + 1)}
                disabled={!pagination.hasNextPage || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1 text-slate-200 hover:border-neon-blue/50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export default memo(NetworkAnalyticsPanel)
