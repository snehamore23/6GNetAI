// Simulated reference data still used by the dashboard UI.
// NOTE: All values below are synthetic/simulated and do NOT represent real 6G connectivity.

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
