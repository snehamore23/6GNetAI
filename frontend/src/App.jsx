import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Cpu,
  Gauge,
  HeartPulse,
  Timer,
} from 'lucide-react'
import AnomalyAlertsPanel from './components/AnomalyAlertsPanel'
import CongestionPanel from './components/CongestionPanel'
import ConnectedDevicesPanel from './components/ConnectedDevicesPanel'
import {
  BandwidthChart,
  LatencyChart,
  ThroughputChart,
} from './components/NetworkCharts'
import NetworkHealthPanel from './components/NetworkHealthPanel'
import Sidebar from './components/Sidebar'
import StatCard from './components/StatCard'
import Topbar from './components/Topbar'
import {
  createInitialMetrics,
  createNextMetricPoint,
  INITIAL_ALERTS,
  INITIAL_DEVICES,
} from './data/simulatedData'
import { getBackendHealth } from './services/api'

const HEALTH_POLL_INTERVAL_MS = 15000

const PAGE_META = {
  overview: {
    title: 'Network Overview',
    subtitle: 'Simulated monitoring dashboard for 6GNetAI',
  },
  performance: {
    title: 'Performance Analytics',
    subtitle: 'Simulated throughput, bandwidth, and latency trends',
  },
  devices: {
    title: 'Connected Devices',
    subtitle: 'Simulated network nodes, traffic usage, and link quality',
  },
  predictions: {
    title: 'AI Congestion Prediction',
    subtitle: 'Simulated forecast preview before Phase 6 ML integration',
  },
  alerts: {
    title: 'Anomalies & Alerts',
    subtitle: 'Simulated anomaly scores and operational notifications',
  },
  health: {
    title: 'Network Health',
    subtitle: 'Composite health score and subsystem breakdown',
  },
}

function App() {
  const [activeTab, setActiveTab] = useState('overview')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isSimulating, setIsSimulating] = useState(true)
  const [metrics, setMetrics] = useState(() => createInitialMetrics(18))
  const [devices] = useState(INITIAL_DEVICES)
  const [alerts, setAlerts] = useState(INITIAL_ALERTS)
  const [backendStatus, setBackendStatus] = useState({
    status: 'checking',
    data: null,
    error: null,
    lastChecked: null,
  })
  const healthAbortRef = useRef(null)

  const checkBackendHealth = useCallback(async ({ silent = false } = {}) => {
    healthAbortRef.current?.abort()
    const controller = new AbortController()
    healthAbortRef.current = controller

    if (!silent) {
      setBackendStatus((prev) => ({ ...prev, status: 'checking', error: null }))
    }

    try {
      const data = await getBackendHealth({ signal: controller.signal })
      if (data?.status !== 'ok') {
        throw new Error('Backend returned an unexpected health response.')
      }
      setBackendStatus({
        status: 'connected',
        data,
        error: null,
        lastChecked: new Date().toLocaleTimeString(),
      })
    } catch (error) {
      if (error.name === 'AbortError') return
      setBackendStatus({
        status: 'disconnected',
        data: null,
        error: error.message || 'Unable to connect to backend API.',
        lastChecked: new Date().toLocaleTimeString(),
      })
    }
  }, [])

  // Check backend health on mount and poll periodically so status stays accurate
  useEffect(() => {
    checkBackendHealth()
    const pollId = setInterval(() => {
      checkBackendHealth({ silent: true })
    }, HEALTH_POLL_INTERVAL_MS)

    return () => {
      clearInterval(pollId)
      healthAbortRef.current?.abort()
    }
  }, [checkBackendHealth])

  // Periodically append a new simulated telemetry point while live simulation is active
  useEffect(() => {
    if (!isSimulating) return undefined

    const intervalId = setInterval(() => {
      setMetrics((prev) => [...prev.slice(1), createNextMetricPoint(prev[prev.length - 1])])
    }, 3000)

    return () => clearInterval(intervalId)
  }, [isSimulating])

  const handleManualTick = () => {
    setMetrics((prev) => [...prev.slice(1), createNextMetricPoint(prev[prev.length - 1])])
  }

  const handleAcknowledgeAlert = (id) => {
    setAlerts((prev) =>
      prev.map((alert) =>
        alert.id === id ? { ...alert, acknowledged: true } : alert,
      ),
    )
  }

  const handleAcknowledgeAll = () => {
    setAlerts((prev) => prev.map((alert) => ({ ...alert, acknowledged: true })))
  }

  const latest = metrics[metrics.length - 1]
  const previous = metrics[metrics.length - 2] ?? latest

  const onlineDevices = useMemo(
    () => devices.filter((d) => d.status !== 'Offline').length,
    [devices],
  )

  const unreadAlerts = useMemo(
    () => alerts.filter((a) => !a.acknowledged).length,
    [alerts],
  )

  const healthScore = useMemo(() => {
    const latencyPenalty = Math.max(0, (latest.latency - 12) * 0.7)
    const loadPenalty = Math.max(0, (latest.bandwidth - 78) * 0.45)
    return Math.max(68, Math.min(99, Math.round(96 - latencyPenalty - loadPenalty)))
  }, [latest.bandwidth, latest.latency])

  const calcDelta = (curr, prev, suffix = '') => {
    const diff = curr - prev
    const sign = diff >= 0 ? '+' : ''
    return `${sign}${diff.toFixed(1)}${suffix}`
  }

  const meta = PAGE_META[activeTab] ?? PAGE_META.overview

  const kpiCards = (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      <StatCard
        label="Download Speed"
        value={latest.download.toFixed(1)}
        unit="Mbps"
        trend={calcDelta(latest.download, previous.download)}
        trendPositive={latest.download >= previous.download}
        subtitle="Simulated peak 990 Mbps"
        icon={ArrowDownCircle}
        accent="blue"
      />
      <StatCard
        label="Upload Speed"
        value={latest.upload.toFixed(1)}
        unit="Mbps"
        trend={calcDelta(latest.upload, previous.upload)}
        trendPositive={latest.upload >= previous.upload}
        subtitle="Simulated uplink flow"
        icon={ArrowUpCircle}
        accent="purple"
      />
      <StatCard
        label="Network Latency"
        value={latest.latency.toFixed(1)}
        unit="ms"
        trend={calcDelta(latest.latency, previous.latency, 'ms')}
        trendPositive={latest.latency <= previous.latency}
        subtitle={`Jitter ${latest.jitter.toFixed(1)} ms`}
        icon={Timer}
        accent="cyan"
      />
      <StatCard
        label="Bandwidth Usage"
        value={latest.bandwidth.toFixed(1)}
        unit="%"
        trend={calcDelta(latest.bandwidth, previous.bandwidth, '%')}
        trendPositive={latest.bandwidth <= 80}
        subtitle="Of simulated 1 Gbps cap"
        icon={Gauge}
        accent="indigo"
      />
      <StatCard
        label="Connected Devices"
        value={`${onlineDevices}/${devices.length}`}
        unit="online"
        trend={devices.length - onlineDevices > 0 ? '1 offline' : 'All up'}
        trendPositive={devices.length - onlineDevices <= 1}
        subtitle="Active simulated nodes"
        icon={Cpu}
        accent="amber"
      />
      <StatCard
        label="Network Health"
        value={healthScore}
        unit="%"
        trend={healthScore >= 90 ? 'Optimal' : 'Healthy'}
        trendPositive={healthScore >= 85}
        subtitle="Composite telemetry score"
        icon={HeartPulse}
        accent="emerald"
      />
    </section>
  )

  return (
    <div className="flex min-h-screen bg-navy-950 text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadAlerts={unreadAlerts}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={meta.title}
          subtitle={meta.subtitle}
          isSimulating={isSimulating}
          onToggleSimulation={() => setIsSimulating((prev) => !prev)}
          onManualTick={handleManualTick}
          unreadAlerts={unreadAlerts}
          onOpenAlerts={() => setActiveTab('alerts')}
          onOpenMenu={() => setMobileMenuOpen(true)}
          lastUpdated={latest.time}
          backendStatus={backendStatus}
          onRetryBackend={() => checkBackendHealth()}
        />

        <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 p-4 sm:p-6">
          {/* Backend disconnection notice (shown only when unreachable) */}
          {backendStatus.status === 'disconnected' && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{backendStatus.error}</span>
              </div>
              <button
                type="button"
                onClick={() => checkBackendHealth()}
                className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1 font-medium text-rose-100 transition-colors hover:bg-rose-500/30"
              >
                Retry
              </button>
            </div>
          )}

          {/* Mobile simulation notice */}
          <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200 md:hidden">
            <span>Simulated data only — not live 6G connectivity</span>
            <span className="h-2 w-2 rounded-full bg-amber-400" />
          </div>

          {activeTab === 'overview' && (
            <>
              {kpiCards}

              <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="xl:col-span-2">
                  <ThroughputChart data={metrics} />
                </div>
                <NetworkHealthPanel healthScore={healthScore} />
              </section>

              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <LatencyChart data={metrics} />
                <BandwidthChart data={metrics} />
              </section>

              <section className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="xl:col-span-2">
                  <CongestionPanel currentBandwidth={latest.bandwidth} />
                </div>
                <div className="xl:col-span-3">
                  <AnomalyAlertsPanel
                    alerts={alerts}
                    onAcknowledge={handleAcknowledgeAlert}
                    onAcknowledgeAll={handleAcknowledgeAll}
                  />
                </div>
              </section>

              <section>
                <ConnectedDevicesPanel devices={devices} />
              </section>
            </>
          )}

          {activeTab === 'performance' && (
            <>
              {kpiCards}
              <ThroughputChart data={metrics} />
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <LatencyChart data={metrics} />
                <BandwidthChart data={metrics} />
              </div>
            </>
          )}

          {activeTab === 'devices' && <ConnectedDevicesPanel devices={devices} />}

          {activeTab === 'predictions' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <CongestionPanel currentBandwidth={latest.bandwidth} />
              </div>
              <NetworkHealthPanel healthScore={healthScore} />
            </div>
          )}

          {activeTab === 'alerts' && (
            <AnomalyAlertsPanel
              alerts={alerts}
              onAcknowledge={handleAcknowledgeAlert}
              onAcknowledgeAll={handleAcknowledgeAll}
            />
          )}

          {activeTab === 'health' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <NetworkHealthPanel healthScore={healthScore} />
              <div className="space-y-6 xl:col-span-2">
                <LatencyChart data={metrics} />
                <BandwidthChart data={metrics} />
              </div>
            </div>
          )}

          <footer className="border-t border-navy-800/80 pt-4 pb-2 text-center text-xs text-slate-500">
            6GNetAI Phase 3 UI Preview • All network metrics, devices, forecasts,
            and alerts are simulated for development.
          </footer>
        </main>
      </div>
    </div>
  )
}

export default App
