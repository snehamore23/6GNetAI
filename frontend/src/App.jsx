import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Cpu,
  Gauge,
  HeartPulse,
  Timer,
} from 'lucide-react'
import {
  BandwidthChart,
  LatencyChart,
  ThroughputChart,
} from './components/NetworkCharts'
import Sidebar from './components/Sidebar'
import StatCard from './components/StatCard'
import Topbar from './components/Topbar'
import { INITIAL_ALERTS } from './data/simulatedData'
import { useAnomalyDetection } from './hooks/useAnomalyDetection'
import { useAnomalyHistory } from './hooks/useAnomalyHistory'
import { useMLPrediction } from './hooks/useMLPrediction'
import { useNetworkAnalytics } from './hooks/useNetworkAnalytics'
import { useNetworkData } from './hooks/useNetworkData'
import { useNetworkHealth } from './hooks/useNetworkHealth'
import { useNetworkInsights } from './hooks/useNetworkInsights'
import { useNetworkScenario } from './hooks/useNetworkScenario'

// Lazy-load secondary dashboard panels to split bundles and speed initial paint
const AnomalyAlertsPanel = lazy(() => import('./components/AnomalyAlertsPanel'))
const AnomalyHistoryPanel = lazy(
  () => import('./components/AnomalyHistoryPanel'),
)
const CongestionPanel = lazy(() => import('./components/CongestionPanel'))
const ConnectedDevicesPanel = lazy(
  () => import('./components/ConnectedDevicesPanel'),
)
const ManualNetworkPredictionPanel = lazy(
  () => import('./components/ManualNetworkPredictionPanel'),
)
const NetworkAnalyticsPanel = lazy(
  () => import('./components/NetworkAnalyticsPanel'),
)
const NetworkHealthPanel = lazy(() => import('./components/NetworkHealthPanel'))
const NetworkInsightsPanel = lazy(
  () => import('./components/NetworkInsightsPanel'),
)
const NetworkScenarioPanel = lazy(
  () => import('./components/NetworkScenarioPanel'),
)

function PanelFallback({ label = 'Loading panel...' }) {
  return (
    <div className="card-surface flex min-h-48 items-center justify-center rounded-2xl p-5 text-xs text-slate-400">
      {label}
    </div>
  )
}

const PAGE_META = {
  overview: {
    title: 'Network Overview',
    subtitle: 'Simulated monitoring dashboard powered by the 6GNetAI backend API',
  },
  performance: {
    title: 'Performance Analytics',
    subtitle: 'Simulated throughput, bandwidth, latency, and packet loss trends',
  },
  analytics: {
    title: 'Network Analytics',
    subtitle: 'Historical trends, averages, and status distribution (in-memory)',
  },
  devices: {
    title: 'Connected Devices',
    subtitle: 'Simulated network devices and link speeds from the backend API',
  },
  predictions: {
    title: 'AI Congestion Prediction',
    subtitle: 'ML network status predictions from simulated backend metrics',
  },
  insights: {
    title: 'AI Network Insights',
    subtitle: 'Rule-based insights assistant analyzing metrics, health, and anomalies',
  },
  alerts: {
    title: 'Anomalies & Alerts',
    subtitle: 'AI anomaly detection (Isolation Forest) and operational alerts',
  },
  health: {
    title: 'Network Health',
    subtitle: 'Backend network status and subsystem breakdown',
  },
}

function App() {
  const [activeTab, setActiveTab] = useState('overview')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isSimulating, setIsSimulating] = useState(true)
  const [alerts, setAlerts] = useState(INITIAL_ALERTS)

  const {
    backendStatus,
    metrics,
    metricsLoading,
    metricsError,
    deviceState,
    recordMetric,
    refreshNow,
    retryAll,
  } = useNetworkData({ isPolling: isSimulating })

  const networkScenario = useNetworkScenario({ onMetricUpdate: recordMetric })

  const handleAcknowledgeAlert = useCallback((id) => {
    setAlerts((prev) =>
      prev.map((alert) =>
        alert.id === id ? { ...alert, acknowledged: true } : alert,
      ),
    )
  }, [])

  const handleAcknowledgeAll = useCallback(() => {
    setAlerts((prev) => prev.map((alert) => ({ ...alert, acknowledged: true })))
  }, [])

  const handleToggleSimulation = useCallback(() => {
    setIsSimulating((prev) => !prev)
  }, [])

  const handleOpenAlerts = useCallback(() => {
    setActiveTab('alerts')
  }, [])

  const handleOpenMenu = useCallback(() => {
    setMobileMenuOpen(true)
  }, [])

  const handleCloseMenu = useCallback(() => {
    setMobileMenuOpen(false)
  }, [])

  const latest = metrics[metrics.length - 1] ?? null
  const previous = metrics.length > 1 ? metrics[metrics.length - 2] : latest

  const mlPrediction = useMLPrediction(latest)
  const anomalyDetection = useAnomalyDetection(latest)
  const anomalyHistory = useAnomalyHistory(anomalyDetection.result, {
    enabled: activeTab === 'alerts',
  })
  const networkAnalytics = useNetworkAnalytics(latest, {
    enabled: activeTab === 'analytics',
  })
  const networkHealth = useNetworkHealth(latest)
  const networkInsights = useNetworkInsights(latest, {
    enabled: activeTab === 'insights',
  })

  const unreadAlerts = useMemo(
    () => alerts.filter((a) => !a.acknowledged).length,
    [alerts],
  )

  const healthScore = networkHealth.health?.healthScore ?? null
  const healthCategory = networkHealth.health?.healthCategory ?? null

  const calcDelta = (curr, prev, suffix = '') => {
    if (curr == null || prev == null || metrics.length < 2) return undefined
    const diff = curr - prev
    const sign = diff >= 0 ? '+' : ''
    return `${sign}${diff.toFixed(1)}${suffix}`
  }

  const meta = PAGE_META[activeTab] ?? PAGE_META.overview
  const isInitialLoading = metricsLoading && !latest

  const kpiCards = (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      <StatCard
        label="Download Speed"
        value={latest ? latest.download.toFixed(1) : '—'}
        unit={latest ? 'Mbps' : undefined}
        trend={calcDelta(latest?.download, previous?.download)}
        trendPositive={latest && previous ? latest.download >= previous.download : true}
        subtitle={
          isInitialLoading ? 'Fetching backend API...' : 'Simulated backend downlink'
        }
        icon={ArrowDownCircle}
        accent="blue"
      />
      <StatCard
        label="Upload Speed"
        value={latest ? latest.upload.toFixed(1) : '—'}
        unit={latest ? 'Mbps' : undefined}
        trend={calcDelta(latest?.upload, previous?.upload)}
        trendPositive={latest && previous ? latest.upload >= previous.upload : true}
        subtitle={
          isInitialLoading ? 'Fetching backend API...' : 'Simulated backend uplink'
        }
        icon={ArrowUpCircle}
        accent="purple"
      />
      <StatCard
        label="Network Latency"
        value={latest ? latest.latency.toFixed(1) : '—'}
        unit={latest ? 'ms' : undefined}
        trend={calcDelta(latest?.latency, previous?.latency, 'ms')}
        trendPositive={latest && previous ? latest.latency <= previous.latency : true}
        subtitle={
          latest
            ? `Packet loss ${latest.packetLoss.toFixed(2)}%`
            : 'Fetching latency...'
        }
        icon={Timer}
        accent="cyan"
      />
      <StatCard
        label="Bandwidth Usage"
        value={latest ? latest.bandwidth.toFixed(1) : '—'}
        unit={latest ? '%' : undefined}
        trend={calcDelta(latest?.bandwidth, previous?.bandwidth, '%')}
        trendPositive={latest ? latest.bandwidth < 80 : true}
        subtitle={
          isInitialLoading ? 'Fetching bandwidth...' : 'Simulated capacity usage'
        }
        icon={Gauge}
        accent="indigo"
      />
      <StatCard
        label="Connected Devices"
        value={
          deviceState.loading && deviceState.devices.length === 0
            ? '—'
            : `${deviceState.onlineDevices}/${deviceState.totalDevices}`
        }
        unit={
          deviceState.loading && deviceState.devices.length === 0
            ? undefined
            : 'online'
        }
        trend={
          deviceState.loading && deviceState.devices.length === 0
            ? undefined
            : `${deviceState.offlineDevices} offline`
        }
        trendPositive={deviceState.offlineDevices <= 2}
        subtitle="Simulated device registry"
        icon={Cpu}
        accent="amber"
      />
      <StatCard
        label="Network Health"
        value={healthScore !== null ? healthScore : '—'}
        unit={healthScore !== null ? '/100' : undefined}
        trend={healthCategory ?? undefined}
        trendPositive={
          healthCategory === 'Excellent' || healthCategory === 'Good'
        }
        subtitle={
          healthScore !== null
            ? 'Weighted backend score'
            : networkHealth.loading
              ? 'Scoring metrics...'
              : 'Health unavailable'
        }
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
        onClose={handleCloseMenu}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={meta.title}
          subtitle={meta.subtitle}
          isSimulating={isSimulating}
          onToggleSimulation={handleToggleSimulation}
          onManualTick={refreshNow}
          unreadAlerts={unreadAlerts}
          onOpenAlerts={handleOpenAlerts}
          onOpenMenu={handleOpenMenu}
          lastUpdated={latest?.time ?? (metricsLoading ? 'Loading...' : 'Unavailable')}
          backendStatus={backendStatus}
          onRetryBackend={retryAll}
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
                onClick={retryAll}
                className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1 font-medium text-rose-100 transition-colors hover:bg-rose-500/30"
              >
                Retry
              </button>
            </div>
          )}

          {/* Active scenario indicator banner (visible across all tabs when active) */}
          {networkScenario.isScenarioActive && networkScenario.activeScenario && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neon-purple/40 bg-neon-purple/10 px-4 py-2 text-xs text-purple-100">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-neon-purple" />
                <span>
                  Scenario Simulator Active:{' '}
                  <strong className="text-white">
                    {networkScenario.activeScenario.name}
                  </strong>{' '}
                  (simulated backend metrics)
                </span>
              </div>
              <button
                type="button"
                onClick={networkScenario.reset}
                disabled={networkScenario.actionLoading !== null}
                className="rounded-lg border border-neon-purple/45 bg-neon-purple/20 px-3 py-1 font-medium text-purple-100 transition-colors hover:bg-neon-purple/30 disabled:opacity-50"
              >
                {networkScenario.actionLoading === 'reset'
                  ? 'Resetting...'
                  : 'Reset Simulation'}
              </button>
            </div>
          )}

          {/* Mobile & tablet simulation notice (pill badge shown on lg+) */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200 lg:hidden">
            <span>Simulated backend data — not live 6G connectivity</span>
            <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
          </div>

          {activeTab === 'overview' && (
            <>
              {kpiCards}

              <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="xl:col-span-2">
                  <ThroughputChart
                    data={metrics}
                    loading={metricsLoading}
                    error={metricsError}
                  />
                </div>
                <Suspense fallback={<PanelFallback label="Loading health panel..." />}>
                  <NetworkHealthPanel healthState={networkHealth} />
                </Suspense>
              </section>

              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <LatencyChart
                  data={metrics}
                  loading={metricsLoading}
                  error={metricsError}
                />
                <BandwidthChart
                  data={metrics}
                  loading={metricsLoading}
                  error={metricsError}
                />
              </section>

              <section className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="xl:col-span-2">
                  <Suspense fallback={<PanelFallback label="Loading AI prediction panel..." />}>
                    <CongestionPanel
                      currentBandwidth={latest?.bandwidth ?? null}
                      predictionState={mlPrediction}
                    />
                  </Suspense>
                </div>
                <div className="xl:col-span-3">
                  <Suspense fallback={<PanelFallback label="Loading alerts panel..." />}>
                    <AnomalyAlertsPanel
                      alerts={alerts}
                      onAcknowledge={handleAcknowledgeAlert}
                      onAcknowledgeAll={handleAcknowledgeAll}
                      anomalyState={anomalyDetection}
                    />
                  </Suspense>
                </div>
              </section>

              <section>
                <Suspense fallback={<PanelFallback label="Loading manual prediction panel..." />}>
                  <ManualNetworkPredictionPanel />
                </Suspense>
              </section>

              <section>
                <Suspense fallback={<PanelFallback label="Loading scenario simulator..." />}>
                  <NetworkScenarioPanel scenarioState={networkScenario} />
                </Suspense>
              </section>

              <section>
                <Suspense fallback={<PanelFallback label="Loading devices panel..." />}>
                  <ConnectedDevicesPanel
                    devices={deviceState.devices}
                    totalDevices={deviceState.totalDevices}
                    onlineDevices={deviceState.onlineDevices}
                    offlineDevices={deviceState.offlineDevices}
                    loading={deviceState.loading}
                    error={deviceState.error}
                  />
                </Suspense>
              </section>
            </>
          )}

          {activeTab === 'performance' && (
            <>
              {kpiCards}
              <ThroughputChart
                data={metrics}
                loading={metricsLoading}
                error={metricsError}
              />
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <LatencyChart
                  data={metrics}
                  loading={metricsLoading}
                  error={metricsError}
                />
                <BandwidthChart
                  data={metrics}
                  loading={metricsLoading}
                  error={metricsError}
                />
              </div>
            </>
          )}

          {activeTab === 'analytics' && (
            <Suspense fallback={<PanelFallback label="Loading network analytics..." />}>
              <NetworkAnalyticsPanel analyticsState={networkAnalytics} />
            </Suspense>
          )}

          {activeTab === 'devices' && (
            <Suspense fallback={<PanelFallback label="Loading devices panel..." />}>
              <ConnectedDevicesPanel
                devices={deviceState.devices}
                totalDevices={deviceState.totalDevices}
                onlineDevices={deviceState.onlineDevices}
                offlineDevices={deviceState.offlineDevices}
                loading={deviceState.loading}
                error={deviceState.error}
              />
            </Suspense>
          )}

          {activeTab === 'predictions' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="xl:col-span-2">
                  <Suspense fallback={<PanelFallback label="Loading AI prediction panel..." />}>
                    <CongestionPanel
                      currentBandwidth={latest?.bandwidth ?? null}
                      predictionState={mlPrediction}
                    />
                  </Suspense>
                </div>
                <Suspense fallback={<PanelFallback label="Loading health panel..." />}>
                  <NetworkHealthPanel healthState={networkHealth} />
                </Suspense>
              </div>
              <Suspense fallback={<PanelFallback label="Loading manual prediction panel..." />}>
                <ManualNetworkPredictionPanel />
              </Suspense>
            </div>
          )}

          {activeTab === 'insights' && (
            <Suspense fallback={<PanelFallback label="Loading AI insights..." />}>
              <NetworkInsightsPanel insightsState={networkInsights} />
            </Suspense>
          )}

          {activeTab === 'alerts' && (
            <div className="space-y-6">
              <Suspense fallback={<PanelFallback label="Loading alerts panel..." />}>
                <AnomalyAlertsPanel
                  alerts={alerts}
                  onAcknowledge={handleAcknowledgeAlert}
                  onAcknowledgeAll={handleAcknowledgeAll}
                  anomalyState={anomalyDetection}
                />
              </Suspense>
              <Suspense fallback={<PanelFallback label="Loading anomaly history..." />}>
                <AnomalyHistoryPanel historyState={anomalyHistory} />
              </Suspense>
            </div>
          )}

          {activeTab === 'health' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <Suspense fallback={<PanelFallback label="Loading health panel..." />}>
                <NetworkHealthPanel healthState={networkHealth} />
              </Suspense>
              <div className="space-y-6 xl:col-span-2">
                <LatencyChart
                  data={metrics}
                  loading={metricsLoading}
                  error={metricsError}
                />
                <BandwidthChart
                  data={metrics}
                  loading={metricsLoading}
                  error={metricsError}
                />
              </div>
            </div>
          )}

          <footer className="border-t border-navy-800/80 pt-4 pb-2 text-center text-xs text-slate-500">
            6GNetAI Phase 7 • Network metrics and devices are simulated by the
            Express backend (not real 6G measurements); status predictions come
            from the Python FastAPI Logistic Regression model.
          </footer>
        </main>
      </div>
    </div>
  )
}

export default App
