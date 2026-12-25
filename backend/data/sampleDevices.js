/**
 * Sample simulated connected network devices for development and testing.
 * NOTE: All devices and private IP addresses are completely fictional.
 * This application does NOT scan your network or access real devices.
 */

export const DEVICE_TYPES = Object.freeze([
  'Laptop',
  'Smartphone',
  'Tablet',
  'Smart TV',
  'IoT Device',
])

export const CONNECTION_TYPES = Object.freeze(['Wi-Fi', 'Ethernet'])

export const DEVICE_STATUSES = Object.freeze(['Online', 'Offline'])

export const SAMPLE_DEVICES = Object.freeze([
  Object.freeze({
    deviceId: 'DEV-001',
    deviceName: 'Workstation Laptop',
    deviceType: 'Laptop',
    ipAddress: '192.168.10.11',
    connectionType: 'Ethernet',
    status: 'Online',
    downloadSpeed: 642.5,
    uploadSpeed: 298.4,
  }),
  Object.freeze({
    deviceId: 'DEV-002',
    deviceName: 'Research Smartphone',
    deviceType: 'Smartphone',
    ipAddress: '192.168.10.14',
    connectionType: 'Wi-Fi',
    status: 'Online',
    downloadSpeed: 318.2,
    uploadSpeed: 124.7,
  }),
  Object.freeze({
    deviceId: 'DEV-003',
    deviceName: 'Living Room Smart TV',
    deviceType: 'Smart TV',
    ipAddress: '192.168.10.22',
    connectionType: 'Ethernet',
    status: 'Online',
    downloadSpeed: 145.8,
    uploadSpeed: 18.6,
  }),
  Object.freeze({
    deviceId: 'DEV-004',
    deviceName: 'Lab Control Tablet',
    deviceType: 'Tablet',
    ipAddress: '192.168.10.27',
    connectionType: 'Wi-Fi',
    status: 'Online',
    downloadSpeed: 210.4,
    uploadSpeed: 86.3,
  }),
  Object.freeze({
    deviceId: 'DEV-005',
    deviceName: 'Edge Sensor Node A',
    deviceType: 'IoT Device',
    ipAddress: '192.168.10.35',
    connectionType: 'Wi-Fi',
    status: 'Online',
    downloadSpeed: 14.2,
    uploadSpeed: 28.9,
  }),
  Object.freeze({
    deviceId: 'DEV-006',
    deviceName: 'Smart Thermostat Hub',
    deviceType: 'IoT Device',
    ipAddress: '192.168.10.41',
    connectionType: 'Wi-Fi',
    status: 'Online',
    downloadSpeed: 6.4,
    uploadSpeed: 9.8,
  }),
  Object.freeze({
    deviceId: 'DEV-007',
    deviceName: 'Guest Laptop',
    deviceType: 'Laptop',
    ipAddress: '192.168.10.53',
    connectionType: 'Wi-Fi',
    status: 'Offline',
    downloadSpeed: 0,
    uploadSpeed: 0,
  }),
  Object.freeze({
    deviceId: 'DEV-008',
    deviceName: 'Conference Room TV',
    deviceType: 'Smart TV',
    ipAddress: '192.168.10.60',
    connectionType: 'Ethernet',
    status: 'Offline',
    downloadSpeed: 0,
    uploadSpeed: 0,
  }),
])
