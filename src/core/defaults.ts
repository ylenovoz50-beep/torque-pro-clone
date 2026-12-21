import type {
  AppSettings,
  DashboardPage,
  PluginItem,
  TorqueScript,
  TripSummary
} from '../types/torque';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'ar',
  theme: 'obsidian',
  unitSystem: 'metric',
  customUnits: {
    speed: 'km/h',
    temp: '°C',
    pressure: 'psi',
    fuel: 'L/100km',
    distance: 'km',
    torque: 'Nm',
    power: 'HP'
  },
  autoRotate: true,
  keepScreenOn: true,
  hudMirrored: false,
  voiceAlertsEnabled: true,
  onboardingCompleted: false,
  adapter: {
    connectionType: 'mock',
    bluetoothDevice: 'OBDLink MX+ (Mock)',
    wifiHost: '192.168.0.10',
    wifiPort: 35000,
    usbBaudRate: 115200,
    fasterCommunication: true,
    disableAutoTiming: false,
    cloneWorkarounds: true,
    preferredProtocol: 0,
    configuredSpeed: 1,
    customHeader: 'Auto'
  },
  logging: {
    fileLoggingEnabled: false,
    webLoggingEnabled: false,
    webLoggingUrl: 'https://your-server.example/torque/log',
    webLoggingEmail: '',
    logIntervalMs: 500,
    includeGps: true,
    includeAccelerometer: true,
    selectedPidIds: ['010C', '010D', '0105', '0111', '0110', '0142']
  },
  vehicle: {
    name: 'My Vehicle (2.0L Turbo)',
    displacementL: 2.0,
    totalWeightKg: 1480,
    fuelType: 'petrol',
    fuelTankCapacityL: 58,
    maxRpmDial: 7000,
    fuelCostPerL: 2.18,
    mpgTrim: 0,
    boostAdjustmentPsi: 0,
    volumetricEfficiencyPct: 85,
    odometerKm: 48250,
    sinceFillupKm: 284,
    tripKm: 0
  },
  alerts: [
    {
      id: 'alert_coolant',
      pidId: '0105',
      operator: 'gt',
      threshold: 105,
      voiceEnabled: true,
      messageAr: 'تحذير! حرارة سائل التبريد مرتفعة جداً',
      messageEn: 'Warning! Engine coolant temperature is too high',
      enabled: true
    },
    {
      id: 'alert_rpm',
      pidId: '010C',
      operator: 'gt',
      threshold: 6200,
      voiceEnabled: true,
      messageAr: 'تنبيه: دورات المحرك قريبة من الخط الأحمر',
      messageEn: 'Alert: Engine RPM approaching redline',
      enabled: true
    },
    {
      id: 'alert_voltage',
      pidId: '0142',
      operator: 'lt',
      threshold: 12.2,
      voiceEnabled: true,
      messageAr: 'تحذير: انخفاض جهد البطارية',
      messageEn: 'Warning! Low battery voltage',
      enabled: true
    }
  ]
};

export const DEFAULT_DASHBOARD_PAGES: DashboardPage[] = [
  {
    id: 'page_main',
    name: 'اللوحة الرئيسية',
    widgets: [
      { id: 'w1', pidId: '010C', type: 'dial_needle', size: 'md', order: 0, showWarning: true },
      { id: 'w2', pidId: '010D', type: 'dial_needle', size: 'md', order: 1, showWarning: true },
      { id: 'w3', pidId: '0105', type: 'digital', size: 'sm', order: 2, showWarning: true },
      { id: 'w4', pidId: 'CALC_FUEL_ECONOMY', type: 'digital', size: 'sm', order: 3, showWarning: false },
      { id: 'w5', pidId: '0111', type: 'bar', size: 'wide', order: 4, showWarning: false },
      { id: 'w6', pidId: 'CALC_BOOST', type: 'half_dial', size: 'md', order: 5, showWarning: true },
      { id: 'w7', pidId: '0142', type: 'dial_meter', size: 'sm', order: 6, showWarning: true },
      { id: 'w8', pidId: '0114', type: 'graph', size: 'wide', order: 7, showWarning: false }
    ]
  },
  {
    id: 'page_perf',
    name: 'الأداء والداينو',
    widgets: [
      { id: 'p1', pidId: 'CALC_HP', type: 'dial_needle', size: 'md', order: 0, showWarning: false },
      { id: 'p2', pidId: 'CALC_TORQUE', type: 'dial_needle', size: 'md', order: 1, showWarning: false },
      { id: 'p3', pidId: '22202F', type: 'dial_meter', size: 'sm', order: 2, showWarning: true },
      { id: 'p4', pidId: '221E1C', type: 'dial_meter', size: 'sm', order: 3, showWarning: true },
      { id: 'p5', pidId: '0104', type: 'bar', size: 'wide', order: 4, showWarning: true },
      { id: 'p6', pidId: '0110', type: 'graph', size: 'wide', order: 5, showWarning: false }
    ]
  }
];

export const DEFAULT_SCRIPTS: TorqueScript[] = [
  {
    id: 'script_coolant_guard',
    type: 'core',
    enabled: true,
    header: {
      scriptTitle: 'Coolant Thermal Guard',
      scriptDescription: 'Monitors coolant temperature and announces voice warnings above threshold.',
      scriptPackage: 'org.prowl.torque.scripts.thermal',
      scriptVersion: '1.0.0',
      scriptAuthor: 'Torque Clone Dev'
    },
    code: `scriptTitle = Coolant Thermal Guard
scriptDescription = Monitors coolant temperature and announces voice warnings above threshold.
scriptPackage = org.prowl.torque.scripts.thermal
scriptVersion = 1.0.0
scriptAuthor = Torque Clone Dev

void onInit() {
  Log.info("Thermal Guard initialized for " + Vehicle.getName());
}

void onOBDConnected() {
  var temp = Sensor.getValue("0105");
  Log.info("OBD connected. Current coolant: " + temp + " °C");
}

void onSensorRead(sensor) {
  var temp = Sensor.getValue("0105");
  Log.info("Coolant=" + temp + " °C | RPM=" + rpm + " | Speed=" + speed + " km/h");
  Speech.speak("Coolant temperature check: " + temp + " degrees");
}

void stop() {
  Log.info("Thermal Guard stopped cleanly.");
}`,
    lastOutput: []
  },
  {
    id: 'script_quick_scan',
    type: 'pushbutton',
    enabled: true,
    header: {
      scriptTitle: 'Quick ECU Check Button',
      scriptDescription: 'Sends ATRV and 0100 to verify adapter voltage and supported PIDs.',
      scriptPackage: 'org.prowl.torque.scripts.diag',
      scriptVersion: '1.0.1',
      scriptAuthor: 'Torque Clone Dev'
    },
    code: `scriptTitle = Quick ECU Check Button
scriptDescription = Sends ATRV and 0100 to verify adapter voltage and supported PIDs.
scriptPackage = org.prowl.torque.scripts.diag
scriptVersion = 1.0.1
scriptAuthor = Torque Clone Dev

void onInit() {
  Log.info("Quick ECU Check ready");
}

void main() {
  PushButton.toast("Running quick diagnostics...");
  OBD.send("ATRV");
  OBD.send("0100");
  Sound.beep();
  Dialog.show("ECU check complete. RPM=" + rpm);
}

void stop() {
  Log.info("Quick ECU Check unloaded");
}`,
    lastOutput: []
  }
];

export const DEFAULT_PLUGINS: PluginItem[] = [
  {
    id: 'torque_scan',
    name: 'TorqueScan (Free)',
    developer: 'Ian Hawkins',
    price: 'Free',
    category: 'Diagnostics',
    installed: true,
    version: '1.8',
    descriptionAr: 'استكشاف الحساسات الممتدة (Extended PIDs) الخاصة بالمصنع.',
    descriptionEn: 'Discover manufacturer-specific Extended PIDs from the ECU.'
  },
  {
    id: 'track_recorder',
    name: 'Track Recorder',
    developer: 'Ian Hawkins',
    price: 'Free',
    category: 'Telemetry',
    installed: true,
    version: '1.4',
    descriptionAr: 'تسجيل فيديو الرحلة مع تراكب بيانات OBD-II والعدادات.',
    descriptionEn: 'Record trip video with real-time OBD-II telemetry overlay.'
  },
  {
    id: 'realtime_charts',
    name: 'Realtime Charts',
    developer: 'Community',
    price: '$1.99',
    category: 'Visualization',
    installed: false,
    version: '2.1',
    descriptionAr: 'رسوم بيانية متقدمة ومتعددة المحاور لمقارنة الحساسات.',
    descriptionEn: 'Advanced multi-axis realtime charts for sensor comparison.'
  },
  {
    id: 'shift_lights',
    name: 'Shift Lights Pro',
    developer: 'Community',
    price: '$1.49',
    category: 'Performance',
    installed: false,
    version: '1.3',
    descriptionAr: 'أضواء تنبيه لتبديل السرعة (Shift Lights) مع صوت.',
    descriptionEn: 'Customizable RPM shift lights overlay with audio alert.'
  },
  {
    id: 'knock_detector',
    name: 'Knock Detector',
    developer: 'Community',
    price: '$2.49',
    category: 'Tuning',
    installed: false,
    version: '1.1',
    descriptionAr: 'مراقبة مؤشرات الطرق (Knock) وتوقيت الإشعال.',
    descriptionEn: 'Monitor engine knock counts and timing retard events.'
  },
  {
    id: 'adv_ex_pack',
    name: 'Advanced EX (Toyota/Hyundai/Kia/Nissan/VW)',
    developer: 'Community',
    price: '$4.95',
    category: 'Enhanced PIDs',
    installed: false,
    version: '3.2',
    descriptionAr: 'حزم PIDs إضافية لموديلات Toyota وHyundai وKia وRenault وFiat وNissan.',
    descriptionEn: 'Extra Enhanced PIDs packs for Toyota, Hyundai, Kia, Renault, Fiat, Nissan.'
  }
];

export const DEFAULT_TRIPS: TripSummary[] = [
  {
    id: 'trip_demo_1',
    name: 'رحلة الصباح — طريق الملك فهد',
    startedAt: Date.now() - 1000 * 60 * 60 * 3,
    endedAt: Date.now() - 1000 * 60 * 60 * 2.5,
    distanceKm: 18.4,
    avgSpeedKmh: 52.3,
    maxSpeedKmh: 114,
    avgFuelL100: 7.6,
    co2Kg: 3.24,
    idlePct: 16,
    cityPct: 48,
    highwayPct: 36,
    points: [
      { lat: 24.692, lon: 46.665, speedKmh: 0, rpm: 820, t: 1 },
      { lat: 24.701, lon: 46.671, speedKmh: 45, rpm: 2100, t: 2 },
      { lat: 24.714, lon: 46.675, speedKmh: 84, rpm: 2650, t: 3 },
      { lat: 24.728, lon: 46.682, speedKmh: 112, rpm: 3100, t: 4 },
      { lat: 24.742, lon: 46.688, speedKmh: 96, rpm: 2480, t: 5 },
      { lat: 24.756, lon: 46.695, speedKmh: 38, rpm: 1800, t: 6 }
    ]
  },
  {
    id: 'trip_demo_2',
    name: 'مشوار المساء — داخل المدينة',
    startedAt: Date.now() - 1000 * 60 * 60 * 26,
    endedAt: Date.now() - 1000 * 60 * 60 * 25.4,
    distanceKm: 9.7,
    avgSpeedKmh: 28.4,
    maxSpeedKmh: 68,
    avgFuelL100: 9.8,
    co2Kg: 2.19,
    idlePct: 31,
    cityPct: 62,
    highwayPct: 7,
    points: [
      { lat: 24.756, lon: 46.695, speedKmh: 0, rpm: 810, t: 1 },
      { lat: 24.748, lon: 46.704, speedKmh: 32, rpm: 1850, t: 2 },
      { lat: 24.739, lon: 46.712, speedKmh: 58, rpm: 2400, t: 3 },
      { lat: 24.726, lon: 46.708, speedKmh: 22, rpm: 1450, t: 4 }
    ]
  }
];
