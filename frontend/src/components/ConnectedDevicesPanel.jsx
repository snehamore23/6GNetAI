import { useState } from 'react'
import {
  Cpu,
  Monitor,
  Router,
  Search,
  Server,
  Smartphone,
  Wifi,
} from 'lucide-react'

const DEVICE_ICONS = {
  router: Router,
  server: Server,
  desktop: Monitor,
  wifi: Wifi,
  smartphone: Smartphone,
  cpu: Cpu,
}

const STATUS_STYLES = {
  Online: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  'High Load': 'bg-neon-purple/20 text-purple-200 border-neon-purple/40',
  Warning: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  Offline: 'bg-slate-600/20 text-slate-300 border-slate-500/35',
}

function ConnectedDevicesPanel({ devices }) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const filteredDevices = devices.filter((device) => {
    const matchesSearch =
      device.name.toLowerCase().includes(query.toLowerCase()) ||
      device.ip.includes(query) ||
      device.zone.toLowerCase().includes(query.toLowerCase())
    const matchesStatus =
      statusFilter === 'All' || device.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const onlineCount = devices.filter((d) => d.status !== 'Offline').length

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Connected Devices
          </h2>
          <p className="text-xs text-slate-400">
            {onlineCount} of {devices.length} simulated nodes active
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search device or IP..."
              className="w-44 rounded-lg border border-navy-700 bg-navy-900 py-1.5 pr-3 pl-8 text-xs text-slate-200 placeholder:text-slate-500 focus:border-neon-blue/60 focus:outline-none sm:w-52"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter devices by status"
            className="rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-neon-purple/60 focus:outline-none"
          >
            <option value="All">All Status</option>
            <option value="Online">Online</option>
            <option value="High Load">High Load</option>
            <option value="Warning">Warning</option>
            <option value="Offline">Offline</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy-700/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <th className="py-3 pr-4">Device</th>
              <th className="px-3 py-3">IP (Simulated)</th>
              <th className="px-3 py-3">Zone</th>
              <th className="px-3 py-3">Traffic</th>
              <th className="px-3 py-3">Latency</th>
              <th className="px-3 py-3">Link Quality</th>
              <th className="py-3 pl-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-800/80">
            {filteredDevices.map((device) => {
              const Icon = DEVICE_ICONS[device.type] ?? Cpu
              const statusClass =
                STATUS_STYLES[device.status] ?? STATUS_STYLES.Offline
              const barWidth = Math.min(100, (device.bandwidthMbps / 350) * 100)

              return (
                <tr
                  key={device.id}
                  className="transition-colors hover:bg-navy-800/45"
                >
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-neon-blue ring-1 ring-navy-700">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-medium text-white">
                        {device.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-300">
                    {device.ip}
                  </td>
                  <td className="px-3 py-3 text-slate-400">{device.zone}</td>
                  <td className="px-3 py-3">
                    <div className="w-28 space-y-1">
                      <span className="text-slate-200">
                        {device.bandwidthMbps} Mbps
                      </span>
                      <div className="h-1.5 overflow-hidden rounded-full bg-navy-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-neon-blue to-neon-purple"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-300">
                    {device.latencyMs > 0 ? `${device.latencyMs} ms` : '—'}
                  </td>
                  <td className="px-3 py-3 text-slate-300">
                    {device.signal > 0 ? `${device.signal}%` : '—'}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusClass}`}
                    >
                      {device.status}
                    </span>
                  </td>
                </tr>
              )
            })}
            {filteredDevices.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="py-8 text-center text-sm text-slate-400"
                >
                  No connected devices match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ConnectedDevicesPanel
