import { memo, useMemo } from 'react'
import { RefreshCw } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

// Stable Recharts prop objects avoid unnecessary SVG recalculations on re-render
const CHART_MARGIN = { top: 8, right: 8, left: -16, bottom: 0 }
const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 }
const AXIS_LINE = { stroke: '#1f2d5c' }
const LATENCY_ACTIVE_DOT = { r: 4, fill: '#22d3ee' }
const LOSS_ACTIVE_DOT = { r: 4, fill: '#818cf8' }
const BAR_RADIUS = [6, 6, 0, 0]
const BANDWIDTH_DOMAIN = [0, 100]
const LATENCY_UNIT_MAP = { latency: ' ms', packetLoss: '%' }

function ChartPlaceholder({ loading, error, heightClass = 'h-60' }) {
  return (
    <div
      className={`flex ${heightClass} w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-navy-700/80 bg-navy-900/40 px-4 text-center text-xs text-slate-400`}
    >
      {loading ? (
        <>
          <RefreshCw className="h-4 w-4 animate-spin text-neon-blue" />
          <span>Loading simulated telemetry from backend API...</span>
        </>
      ) : (
        <span>
          {error
            ? 'Unable to load chart data — backend disconnected.'
            : 'No telemetry samples received yet.'}
        </span>
      )}
    </div>
  )
}

function ChartTooltip({ active, payload, label, unitSuffix = '', unitMap }) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-navy-700 bg-navy-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
      <p className="mb-1.5 font-semibold text-slate-200">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => {
          const suffix = unitMap?.[entry.dataKey] ?? unitSuffix
          return (
            <div
              key={entry.dataKey}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-slate-300">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}
              </span>
              <span className="font-semibold text-white">
                {entry.value}
                {suffix}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ThroughputChartComponent({ data, loading = false, error = null }) {
  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Download &amp; Upload Speed
          </h2>
          <p className="text-xs text-slate-400">
            Simulated backend throughput in Mbps (refreshes every 5s)
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-neon-blue" />
            Download
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-neon-purple" />
            Upload
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <ChartPlaceholder loading={loading} error={error} heightClass="h-64" />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={CHART_MARGIN}
            >
              <defs>
                <linearGradient id="downloadGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="uploadGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a855f7" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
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
              <YAxis
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<ChartTooltip unitSuffix=" Mbps" />} />
              <Area
                type="monotone"
                dataKey="download"
                name="Download"
                stroke="#38bdf8"
                strokeWidth={2.2}
                fill="url(#downloadGrad)"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="upload"
                name="Upload"
                stroke="#a855f7"
                strokeWidth={2.2}
                fill="url(#uploadGrad)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

function LatencyChartComponent({ data, loading = false, error = null }) {
  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Network Latency &amp; Packet Loss
          </h2>
          <p className="text-xs text-slate-400">
            Simulated round-trip delay (ms) and packet loss (%)
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-neon-cyan" />
            Latency
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-neon-indigo" />
            Packet Loss
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <ChartPlaceholder loading={loading} error={error} heightClass="h-60" />
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={CHART_MARGIN}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2d5c" />
              <XAxis
                dataKey="time"
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={AXIS_LINE}
                minTickGap={24}
              />
              <YAxis
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={
                  <ChartTooltip
                    unitMap={LATENCY_UNIT_MAP}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="latency"
                name="Latency"
                stroke="#22d3ee"
                strokeWidth={2.2}
                dot={false}
                activeDot={LATENCY_ACTIVE_DOT}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="packetLoss"
                name="Packet Loss"
                stroke="#818cf8"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
                activeDot={LOSS_ACTIVE_DOT}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

function BandwidthChartComponent({ data, loading = false, error = null }) {
  const recent = useMemo(() => data.slice(-10), [data])

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">Bandwidth Usage</h2>
          <p className="text-xs text-slate-400">
            Simulated utilization percentage (last 10 samples)
          </p>
        </div>
        <span className="rounded-full border border-neon-purple/35 bg-neon-purple/10 px-2.5 py-0.5 text-xs font-medium text-purple-300">
          100% Cap
        </span>
      </div>

      {recent.length === 0 ? (
        <ChartPlaceholder loading={loading} error={error} heightClass="h-60" />
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={recent}
              margin={CHART_MARGIN}
            >
              <defs>
                <linearGradient id="bandwidthGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.75} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2d5c" />
              <XAxis
                dataKey="time"
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={AXIS_LINE}
              />
              <YAxis
                domain={BANDWIDTH_DOMAIN}
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<ChartTooltip unitSuffix="%" />} />
              <Bar
                dataKey="bandwidth"
                name="Utilization"
                fill="url(#bandwidthGrad)"
                radius={BAR_RADIUS}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

export const ThroughputChart = memo(ThroughputChartComponent)
export const LatencyChart = memo(LatencyChartComponent)
export const BandwidthChart = memo(BandwidthChartComponent)
