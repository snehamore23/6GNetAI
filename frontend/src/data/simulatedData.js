// Simulated data generator for Phase 3 UI development.
// NOTE: All values below are synthetic/simulated and do NOT represent real 6G connectivity.

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const round = (value, decimals = 1) => {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export function formatTimeLabel(date = new Date()) {
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function createInitialMetrics(points = 18) {
  const now = Date.now()
  const series = []

  let download = 760
  let upload = 310
  let latency = 11.4
  let bandwidth = 62

  for (let i = points - 1; i >= 0; i -= 1) {
    const timestamp = new Date(now - i * 3000)
    download = clamp(download + (Math.random() - 0.47) * 58, 520, 980)
    upload = clamp(upload + (Math.random() - 0.48) * 32, 180, 490)
    latency = clamp(latency + (Math.random() - 0.5) * 2.4, 6.2, 24.5)
    bandwidth = clamp(bandwidth + (Math.random() - 0.46) * 5.2, 38, 92)

    series.push({
      time: formatTimeLabel(timestamp),
      download: round(download, 1),
      upload: round(upload, 1),
      latency: round(latency, 1),
      jitter: round(clamp(latency * 0.14 + Math.random() * 0.8, 0.7, 4.5), 1),
      bandwidth: round(bandwidth, 1),
      capacity: 100,
    })
  }

  return series
}

export function createNextMetricPoint(prevPoint) {
  const download = clamp(prevPoint.download + (Math.random() - 0.48) * 52, 500, 990)
  const upload = clamp(prevPoint.upload + (Math.random() - 0.48) * 28, 175, 500)
  const latency = clamp(prevPoint.latency + (Math.random() - 0.49) * 2.6, 5.8, 28.0)
  const bandwidth = clamp(
    prevPoint.bandwidth + (Math.random() - 0.46) * 5.0,
    36,
    95,
  )

  return {
    time: formatTimeLabel(new Date()),
    download: round(download, 1),
    upload: round(upload, 1),
    latency: round(latency, 1),
    jitter: round(clamp(latency * 0.15 + Math.random() * 0.9, 0.6, 5.2), 1),
    bandwidth: round(bandwidth, 1),
    capacity: 100,
  }
}

export const INITIAL_DEVICES = [
  {
    id: 'dev-01',
    name: 'Core Gateway Alpha',
    type: 'router',
    ip: '192.168.10.1',
    bandwidthMbps: 312.4,
    latencyMs: 6.2,
    signal: 99,
    status: 'Online',
    zone: 'Backbone',
  },
  {
    id: 'dev-02',
    name: 'Edge Node North-04',
    type: 'server',
    ip: '192.168.10.14',
    bandwidthMbps: 248.9,
    latencyMs: 9.8,
    signal: 95,
    status: 'Online',
    zone: 'Sector A',
  },
  {
    id: 'dev-03',
    name: 'Analytics Workstation',
    type: 'desktop',
    ip: '192.168.10.22',
    bandwidthMbps: 142.5,
    latencyMs: 11.4,
    signal: 92,
    status: 'Online',
    zone: 'Lab Floor',
  },
  {
    id: 'dev-04',
    name: 'Smart Hub East-02',
    type: 'wifi',
    ip: '192.168.10.37',
    bandwidthMbps: 184.1,
    latencyMs: 18.6,
    signal: 78,
    status: 'High Load',
    zone: 'Sector B',
  },
  {
    id: 'dev-05',
    name: 'Mobile Relay Unit 09',
    type: 'smartphone',
    ip: '192.168.10.51',
    bandwidthMbps: 67.3,
    latencyMs: 14.1,
    signal: 84,
    status: 'Online',
    zone: 'Sector C',
  },
  {
    id: 'dev-06',
    name: 'IoT Sensor Cluster B',
    type: 'cpu',
    ip: '192.168.10.68',
    bandwidthMbps: 28.6,
    latencyMs: 24.3,
    signal: 66,
    status: 'Warning',
    zone: 'Sector B',
  },
  {
    id: 'dev-07',
    name: 'Backup Storage Node',
    type: 'server',
    ip: '192.168.10.84',
    bandwidthMbps: 0,
    latencyMs: 0,
    signal: 0,
    status: 'Offline',
    zone: 'Vault',
  },
  {
    id: 'dev-08',
    name: 'Field Tablet 03',
    type: 'smartphone',
    ip: '192.168.10.95',
    bandwidthMbps: 54.2,
    latencyMs: 12.7,
    signal: 89,
    status: 'Online',
    zone: 'Sector A',
  },
]

export const CONGESTION_FORECAST = [
  { horizon: '-15m', actual: 58, predicted: null, threshold: 80 },
  { horizon: '-10m', actual: 63, predicted: null, threshold: 80 },
  { horizon: '-5m', actual: 67, predicted: null, threshold: 80 },
  { horizon: 'Now', actual: 69, predicted: 69, threshold: 80 },
  { horizon: '+5m', actual: null, predicted: 74, threshold: 80 },
  { horizon: '+10m', actual: null, predicted: 79, threshold: 80 },
  { horizon: '+15m', actual: null, predicted: 84, threshold: 80 },
  { horizon: '+20m', actual: null, predicted: 78, threshold: 80 },
  { horizon: '+25m', actual: null, predicted: 71, threshold: 80 },
  { horizon: '+30m', actual: null, predicted: 65, threshold: 80 },
]

export const CONGESTION_FACTORS = [
  { label: 'Peak Traffic Velocity', score: 78, accent: 'purple' },
  { label: 'Queue Buffer Pressure', score: 62, accent: 'blue' },
  { label: 'Retransmission Drift', score: 34, accent: 'cyan' },
]

export const INITIAL_ALERTS = [
  {
    id: 'alt-01',
    severity: 'critical',
    title: 'Predicted congestion window in ~15 min',
    description:
      'Simulated forecast indicates Sector B load may exceed the 80% threshold during peak burst.',
    node: 'Smart Hub East-02',
    time: '2 min ago',
    type: 'Congestion',
    acknowledged: false,
  },
  {
    id: 'alt-02',
    severity: 'warning',
    title: 'Latency spike detected on IoT uplink',
    description:
      'Simulated latency briefly crossed 24 ms, above the 18 ms baseline for Sensor Cluster B.',
    node: 'IoT Sensor Cluster B',
    time: '7 min ago',
    type: 'Anomaly',
    acknowledged: false,
  },
  {
    id: 'alt-03',
    severity: 'warning',
    title: 'Unusual outbound packet burst',
    description:
      'Simulated upload throughput rose 38% above rolling 1-hour average.',
    node: 'Edge Node North-04',
    time: '14 min ago',
    type: 'Anomaly',
    acknowledged: false,
  },
  {
    id: 'alt-04',
    severity: 'info',
    title: 'Backup Storage Node unreachable',
    description:
      'Simulated heartbeat check missed 3 intervals. Device marked offline in view.',
    node: 'Backup Storage Node',
    time: '28 min ago',
    type: 'Availability',
    acknowledged: true,
  },
  {
    id: 'alt-05',
    severity: 'info',
    title: 'Simulated traffic profile stabilized',
    description:
      'Backbone packet delivery returned to 99.94% after routine synthetic burst test.',
    node: 'Core Gateway Alpha',
    time: '45 min ago',
    type: 'System',
    acknowledged: true,
  },
]

export const ANOMALY_SUMMARY = [
  { label: 'Packet Loss Spike', count: 2, score: 0.72, status: 'Elevated' },
  { label: 'Latency Drift', count: 4, score: 0.81, status: 'Detected' },
  { label: 'Traffic Burst', count: 3, score: 0.64, status: 'Monitoring' },
  { label: 'Port Scan Pattern', count: 0, score: 0.08, status: 'Clear' },
]

export const HEALTH_SUBSYSTEMS = [
  { name: 'Core Routing', value: 98, detail: 'Optimal throughput' },
  { name: 'Packet Delivery', value: 99, detail: '0.06% simulated loss' },
  { name: 'Node Availability', value: 88, detail: '7 of 8 devices online' },
  { name: 'Link Quality', value: 91, detail: 'Low jitter variance' },
  { name: 'Load Headroom', value: 76, detail: 'Moderate spare capacity' },
]
