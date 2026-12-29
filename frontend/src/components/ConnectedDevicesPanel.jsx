import { memo, useMemo, useState } from 'react'
import {
  Cpu,
  Laptop,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  Tv,
} from 'lucide-react'

const DEVICE_ICONS = {
  Laptop,
  Smartphone,
  Tablet,
  'Smart TV': Tv,
  'IoT Device': Cpu,
}

const STATUS_STYLES = {
  Online: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  Offline: 'bg-slate-600/20 text-slate-300 border-slate-500/35',
}

function ConnectedDevicesPanel({
  devices = [],
  totalDevices = devices.length,
  onlineDevices = 0,
  offlineDevices = 0,
  loading = false,
  error = null,
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const filteredDevices = useMemo(() => {
    const q = query.toLowerCase()
    return devices.filter((device) => {
      const matchesSearch =
        device.deviceName.toLowerCase().includes(q) ||
        device.ipAddress.includes(query) ||
        device.deviceType.toLowerCase().includes(q) ||
        device.connectionType.toLowerCase().includes(q)
      const matchesStatus =
        statusFilter === 'All' || device.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [devices, query, statusFilter])

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Connected Devices
          </h2>
          <p className="text-xs text-slate-400">
            {onlineDevices} online • {offlineDevices} offline • {totalDevices}{' '}
            total simulated devices
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-auto">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search device or IP..."
              className="w-full rounded-lg border border-navy-700 bg-navy-900 py-1.5 pr-3 pl-8 text-xs text-slate-200 placeholder:text-slate-500 focus:border-neon-blue/60 focus:outline-none sm:w-52"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter devices by status"
            className="w-full rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-neon-purple/60 focus:outline-none sm:w-auto"
          >
            <option value="All">All Status</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy-700/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <th className="py-3 pr-4">Device</th>
              <th className="px-3 py-3">Type</th>
              <th className="px-3 py-3">IP (Simulated)</th>
              <th className="px-3 py-3">Connection</th>
              <th className="px-3 py-3">Download</th>
              <th className="px-3 py-3">Upload</th>
              <th className="py-3 pl-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-800/80">
            {loading && devices.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-8 text-center text-xs text-slate-400"
                >
                  <span className="inline-flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin text-neon-blue" />
                    Loading simulated devices from backend API...
                  </span>
                </td>
              </tr>
            ) : error && devices.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-8 text-center text-xs text-rose-300"
                >
                  Unable to load connected devices — backend disconnected.
                </td>
              </tr>
            ) : (
              filteredDevices.map((device) => {
                const Icon = DEVICE_ICONS[device.deviceType] ?? Cpu
                const statusClass =
                  STATUS_STYLES[device.status] ?? STATUS_STYLES.Offline
                const totalSpeed = device.downloadSpeed + device.uploadSpeed
                const barWidth = Math.min(100, (totalSpeed / 950) * 100)

                return (
                  <tr
                    key={device.deviceId}
                    className="transition-colors hover:bg-navy-800/45"
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-neon-blue ring-1 ring-navy-700">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium text-white">
                            {device.deviceName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {device.deviceId}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-300">
                      {device.deviceType}
                    </td>
                    <td className="px-3 py-3 font-mono text-slate-300">
                      {device.ipAddress}
                    </td>
                    <td className="px-3 py-3 text-slate-400">
                      {device.connectionType}
                    </td>
                    <td className="px-3 py-3">
                      <div className="w-28 space-y-1">
                        <span className="text-slate-200">
                          {device.downloadSpeed} Mbps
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
                      {device.uploadSpeed} Mbps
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
              })
            )}
            {!loading &&
              !(error && devices.length === 0) &&
              filteredDevices.length === 0 && (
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

export default memo(ConnectedDevicesPanel)
