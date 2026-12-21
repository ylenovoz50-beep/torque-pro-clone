export type Language = 'ar' | 'en';
export type ConnectionType = 'mock' | 'bt_classic' | 'ble' | 'usb' | 'wifi';
export type UnitSystem = 'metric' | 'imperial' | 'custom';
export type ThemeId = 'obsidian' | 'cobalt' | 'carbon' | 'amber_night' | 'hud_green';

export type GaugeType =
  | 'dial_needle'
  | 'dial_meter'
  | 'half_dial'
  | 'digital'
  | 'bar'
  | 'graph';

export type GaugeSize = 'sm' | 'md' | 'lg' | 'wide';

export type PIDCategory =
  | 'engine'
  | 'speed'
  | 'temperature'
  | 'fuel'
  | 'air_turbo'
  | 'oxygen'
  | 'electrical'
  | 'emissions'
  | 'transmission'
  | 'gps'
  | 'custom';

export type AppScreen =
  | 'menu'
  | 'realtime'
  | 'faults'
  | 'map'
  | 'tests'
  | 'graphing'
  | 'adapter'
  | 'pids'
  | 'dyno'
  | 'can_monitor'
  | 'scripts'
  | 'plugins'
  | 'settings'
  | 'profile'
  | 'help';

export type DrivingScenario = 'idle' | 'city' | 'highway' | 'sport' | 'fault_demo';

export interface PIDDefinition {
  id: string;
  name: string;
  nameAr: string;
  shortName: string;
  modeAndPid: string; // e.g., '010C', '22202F'
  equation: string;
  min: number;
  max: number;
  warningThreshold?: number;
  units: string;
  header: string; // 'Auto', '', '7E0', '7E1', '7E4', 'TCM'
  category: PIDCategory;
  isStandard: boolean;
  isEnhanced?: boolean;
  isCustom?: boolean;
  ecuSupported: boolean;
  decimals?: number;
}

export interface LiveReading {
  pidId: string;
  value: number;
  rawBytes: number[];
  rawHex: string;
  timestamp: number;
  minRecorded: number;
  maxRecorded: number;
  history: { t: number; v: number }[];
}

export interface GaugeWidget {
  id: string;
  pidId: string;
  type: GaugeType;
  size: GaugeSize;
  order: number;
  showWarning: boolean;
  customMin?: number;
  customMax?: number;
  warningAbove?: number;
  warningBelow?: number;
  labelOverride?: string;
}

export interface DashboardPage {
  id: string;
  name: string;
  widgets: GaugeWidget[];
}

export interface DTCEntry {
  code: string;
  status: 'stored' | 'pending' | 'permanent';
  descriptionEn: string;
  descriptionAr: string;
  system: string;
  severity: 'low' | 'medium' | 'high';
  causesAr: string[];
  causesEn: string[];
  freezeFrame?: {
    rpm: number;
    speedKmh: number;
    coolantC: number;
    engineLoadPct: number;
    shortFuelTrimPct: number;
    timestamp: number;
  };
}

export interface IMReadinessMonitor {
  id: string;
  nameEn: string;
  nameAr: string;
  status: 'ready' | 'not_ready' | 'unsupported';
}

export interface Mode06TestResult {
  tid: string;
  cid: string;
  nameEn: string;
  nameAr: string;
  value: number;
  min: number;
  max: number;
  units: string;
  passed: boolean;
}

export interface DBCMessage {
  idHex: string;
  name: string;
  dlc: number;
  signals: {
    name: string;
    startBit: number;
    length: number;
    scale: number;
    offset: number;
    unit: string;
  }[];
}

export interface CANFrame {
  timestamp: number;
  idHex: string;
  dlc: number;
  bytes: number[];
  decodedName?: string;
  decodedSignals?: Record<string, string>;
}

export interface VehicleProfile {
  name: string;
  displacementL: number;
  totalWeightKg: number;
  fuelType: 'petrol' | 'diesel' | 'e85' | 'hybrid';
  fuelTankCapacityL: number;
  maxRpmDial: number;
  fuelCostPerL: number;
  mpgTrim: number;
  boostAdjustmentPsi: number;
  volumetricEfficiencyPct: number;
  odometerKm: number;
  sinceFillupKm: number;
  tripKm: number;
}

export interface AlertRule {
  id: string;
  pidId: string;
  operator: 'gt' | 'lt';
  threshold: number;
  voiceEnabled: boolean;
  messageAr: string;
  messageEn: string;
  enabled: boolean;
  lastTriggeredAt?: number;
}

export interface AdapterSettings {
  connectionType: ConnectionType;
  bluetoothDevice: string;
  wifiHost: string;
  wifiPort: number;
  usbBaudRate: number;
  fasterCommunication: boolean;
  disableAutoTiming: boolean; // Slow mode
  cloneWorkarounds: boolean;
  preferredProtocol: number; // 0 = Auto, 6 = ISO 15765-4 CAN
  configuredSpeed: 1 | 2 | 3; // 1 = fast, 2 = medium, 3 = slow
  customHeader: string;
}

export interface LoggingSettings {
  fileLoggingEnabled: boolean;
  webLoggingEnabled: boolean;
  webLoggingUrl: string;
  webLoggingEmail: string;
  logIntervalMs: number;
  includeGps: boolean;
  includeAccelerometer: boolean;
  selectedPidIds: string[];
}

export interface LogRecord {
  gpsTime: number;
  deviceTime: number;
  longitude: number;
  latitude: number;
  gpsSpeedMps: number;
  hdop: number;
  altitude: number;
  bearing: number;
  gx: number;
  gy: number;
  gz: number;
  gCalibrated: number;
  values: Record<string, number | null>;
}

export interface TripSummary {
  id: string;
  name: string;
  startedAt: number;
  endedAt: number;
  distanceKm: number;
  avgSpeedKmh: number;
  maxSpeedKmh: number;
  avgFuelL100: number;
  co2Kg: number;
  idlePct: number;
  cityPct: number;
  highwayPct: number;
  points: { lat: number; lon: number; speedKmh: number; rpm: number; t: number }[];
}

export interface ScriptHeader {
  scriptTitle: string;
  scriptDescription: string;
  scriptPackage: string;
  scriptVersion: string;
  scriptAuthor: string;
}

export interface TorqueScript {
  id: string;
  type: 'core' | 'pushbutton';
  enabled: boolean;
  code: string;
  header: ScriptHeader;
  lastOutput: string[];
  lastError?: string;
  lastRunAt?: number;
}

export interface PluginItem {
  id: string;
  name: string;
  developer: string;
  price: string;
  category: string;
  installed: boolean;
  descriptionAr: string;
  descriptionEn: string;
  version: string;
}

export interface AppSettings {
  language: Language;
  theme: ThemeId;
  unitSystem: UnitSystem;
  customUnits: {
    speed: 'km/h' | 'mph';
    temp: '°C' | '°F';
    pressure: 'psi' | 'bar' | 'kPa';
    fuel: 'L/100km' | 'MPG' | 'km/L';
    distance: 'km' | 'mi';
    torque: 'Nm' | 'ft-lb';
    power: 'HP' | 'kW';
  };
  autoRotate: boolean;
  keepScreenOn: boolean;
  hudMirrored: boolean;
  voiceAlertsEnabled: boolean;
  onboardingCompleted: boolean;
  adapter: AdapterSettings;
  logging: LoggingSettings;
  vehicle: VehicleProfile;
  alerts: AlertRule[];
}

export interface ATCommandLog {
  id: string;
  timestamp: number;
  command: string;
  response: string;
  latencyMs: number;
  note?: string;
}

export interface TelemetrySnapshot {
  lat: number;
  lon: number;
  gpsSpeedKmh: number;
  altitudeM: number;
  bearingDeg: number;
  hdop: number;
  gx: number;
  gy: number;
  gz: number;
  estimatedHp: number;
  estimatedKw: number;
  estimatedTorqueNm: number;
  boostPsi: number;
  fuelL100km: number;
  fuelMpg: number;
  fuelKpl: number;
  co2Gkm: number;
  idlePct: number;
  cityPct: number;
  highwayPct: number;
  zeroToSixtyMphSec: number | null;
  zeroToHundredKmhSec: number | null;
  currentAccelRunSec: number | null;
  isAccelArmed: boolean;
}
