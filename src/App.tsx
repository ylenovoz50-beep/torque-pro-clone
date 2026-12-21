import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Car,
  Cpu,
  Gauge,
  HelpCircle,
  Home,
  LineChart,
  MapPin,
  Plug,
  Puzzle,
  Search,
  Settings,
  Terminal,
  Zap
} from 'lucide-react';
import { OnboardingWizard } from './components/OnboardingWizard';
import { createTorqueService } from './core/aidlService';
import {
  DEFAULT_DASHBOARD_PAGES,
  DEFAULT_PLUGINS,
  DEFAULT_SCRIPTS,
  DEFAULT_SETTINGS,
  DEFAULT_TRIPS
} from './core/defaults';
import {
  DEFAULT_IM_MONITORS,
  INITIAL_MOCK_DTCS,
  MOCK_MODE06_RESULTS
} from './core/dtcDatabase';
import { DEFAULT_DBC_SAMPLE, ELM327Engine, parseDbcFile } from './core/elm327';
import { evaluateEquation } from './core/equationParser';
import { DEFAULT_PIDS } from './core/pidDatabase';
import {
  calculateFuelEconomy,
  calculateVirtualDyno,
  createInitialTelemetry,
  exportTrackLogCsv
} from './core/telemetry';
import { CanMonitorScreen, DynoPerformanceScreen, PidsManagerScreen } from './screens/AdvancedScreens';
import { AdapterStatusScreen, GraphingScreen, MapViewScreen, TestResultsScreen } from './screens/DiagnosticsScreens';
import { HelpScreen, PluginsAidlScreen, ScriptsScreen, SettingsScreen, VehicleProfileScreen } from './screens/ExtensionsScreens';
import { FaultCodesScreen } from './screens/FaultCodesScreen';
import { MainMenuScreen } from './screens/MainMenuScreen';
import { RealtimeScreen } from './screens/RealtimeScreen';
import type {
  AppScreen,
  AppSettings,
  CANFrame,
  DBCMessage,
  DTCEntry,
  DashboardPage,
  DrivingScenario,
  GaugeWidget,
  IMReadinessMonitor,
  LiveReading,
  LogRecord,
  PIDDefinition,
  PluginItem,
  TelemetrySnapshot,
  TorqueScript
} from './types/torque';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadStored('torque_settings_v1', DEFAULT_SETTINGS)
  );
  const [screen, setScreen] = useState<AppScreen>('menu');
  const [pids, setPids] = useState<PIDDefinition[]>(() =>
    loadStored('torque_pids_v1', DEFAULT_PIDS)
  );
  const [pages, setPages] = useState<DashboardPage[]>(() =>
    loadStored('torque_pages_v1', DEFAULT_DASHBOARD_PAGES)
  );
  const [activePageId, setActivePageId] = useState<string>(DEFAULT_DASHBOARD_PAGES[0].id);
  const [scripts, setScripts] = useState<TorqueScript[]>(() =>
    loadStored('torque_scripts_v1', DEFAULT_SCRIPTS)
  );
  const [plugins, setPlugins] = useState<PluginItem[]>(() =>
    loadStored('torque_plugins_v1', DEFAULT_PLUGINS)
  );
  const [dtcs, setDtcs] = useState<DTCEntry[]>(INITIAL_MOCK_DTCS);
  const [imMonitors, setImMonitors] = useState<IMReadinessMonitor[]>(DEFAULT_IM_MONITORS);
  const [milOn, setMilOn] = useState(true);
  const [scenario, setScenario] = useState<DrivingScenario>('city');
  const [readings, setReadings] = useState<Record<string, LiveReading>>({});
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(createInitialTelemetry);
  const [dbcMessages, setDbcMessages] = useState<DBCMessage[]>(() => parseDbcFile(DEFAULT_DBC_SAMPLE));
  const [canFrames, setCanFrames] = useState<CANFrame[]>([]);
  const [isLogging, setIsLogging] = useState(false);
  const [logRecords, setLogRecords] = useState<LogRecord[]>([]);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);
  const [clock, setClock] = useState('');

  const elmRef = useRef<ELM327Engine>(new ELM327Engine());
  const readingsRef = useRef<Record<string, LiveReading>>({});
  const settingsRef = useRef<AppSettings>(settings);
  const pidsRef = useRef<PIDDefinition[]>(pids);
  const logCountRef = useRef(0);
  const accelStartRef = useRef<number | null>(null);

  settingsRef.current = settings;
  pidsRef.current = pids;
  logCountRef.current = logRecords.length;

  // Persist user data
  useEffect(() => {
    try {
      localStorage.setItem('torque_settings_v1', JSON.stringify(settings));
    } catch {}
    document.documentElement.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = settings.language;
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem('torque_pids_v1', JSON.stringify(pids));
    } catch {}
  }, [pids]);

  useEffect(() => {
    try {
      localStorage.setItem('torque_pages_v1', JSON.stringify(pages));
    } catch {}
  }, [pages]);

  useEffect(() => {
    try {
      localStorage.setItem('torque_scripts_v1', JSON.stringify(scripts));
    } catch {}
  }, [scripts]);

  useEffect(() => {
    try {
      localStorage.setItem('torque_plugins_v1', JSON.stringify(plugins));
    } catch {}
  }, [plugins]);

  // Initialize ELM327 adapter on startup
  useEffect(() => {
    elmRef.current.initialize(settings.adapter);
    elmRef.current.setScenario('city');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const speak = useCallback((text: string) => {
    setAlertBanner(text);
    setTimeout(() => setAlertBanner((cur) => (cur === text ? null : cur)), 4500);
    if (settingsRef.current.voiceAlertsEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = settingsRef.current.language === 'ar' ? 'ar-SA' : 'en-US';
        window.speechSynthesis.speak(utter);
      } catch {}
    }
  }, []);

  // Main live OBD-II polling + equation parser + telemetry loop
  useEffect(() => {
    const dtSec = 0.25;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setClock(new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

      const elm = elmRef.current;
      const sim = elm.stepSimulation(dtSec);
      const currentPids = pidsRef.current;
      const curSettings = settingsRef.current;

      const stdMap: Record<string, number> = {
        '0C': sim.rpm,
        '0D': sim.speedKmh,
        '05': sim.coolantC,
        '0F': sim.iatC,
        '10': sim.mafGs
      };
      const namedMap: Record<string, number> = {};
      const nextReadings: Record<string, LiveReading> = { ...readingsRef.current };

      for (const p of currentPids) {
        if (p.modeAndPid === 'CALC') continue;
        const bytes = elm.getRawBytesForPid(p);
        let value = 0;
        try {
          value = evaluateEquation(p.equation, {
            bytes,
            standardPids: stdMap,
            namedSensors: namedMap
          });
        } catch {
          value = 0;
        }
        namedMap[p.name] = value;

        const prev = nextReadings[p.id];
        const history = prev ? [...prev.history.slice(-59), { t: now, v: value }] : [{ t: now, v: value }];
        nextReadings[p.id] = {
          pidId: p.id,
          value,
          rawBytes: bytes,
          rawHex: bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' '),
          timestamp: now,
          minRecorded: prev ? Math.min(prev.minRecorded, value) : value,
          maxRecorded: prev ? Math.max(prev.maxRecorded, value) : value,
          history
        };
      }

      // Derived telemetry (Dyno, Fuel Economy, Boost)
      const dyno = calculateVirtualDyno(sim.rpm, sim.loadPct, sim.mafGs, curSettings.vehicle);
      const fuel = calculateFuelEconomy(sim.mafGs, sim.speedKmh, curSettings.vehicle);
      const boostPsi = (sim.mapKpa - sim.baroKpa) * 0.145038 + curSettings.vehicle.boostAdjustmentPsi;

      const calcPairs: [string, number][] = [
        ['CALC_BOOST', boostPsi],
        ['CALC_FUEL_ECONOMY', fuel.lPer100km],
        ['CALC_HP', dyno.hp],
        ['CALC_TORQUE', dyno.torqueNm]
      ];
      for (const [id, val] of calcPairs) {
        const prev = nextReadings[id];
        nextReadings[id] = {
          pidId: id,
          value: val,
          rawBytes: [],
          rawHex: 'CALC',
          timestamp: now,
          minRecorded: prev ? Math.min(prev.minRecorded, val) : val,
          maxRecorded: prev ? Math.max(prev.maxRecorded, val) : val,
          history: prev ? [...prev.history.slice(-59), { t: now, v: val }] : [{ t: now, v: val }]
        };
      }

      readingsRef.current = nextReadings;
      setReadings(nextReadings);

      // Distance integration (Trip / Since Fill-up / Odometer)
      const distDeltaKm = (sim.speedKmh / 3600) * dtSec;
      if (distDeltaKm > 0) {
        setSettings((prev) => ({
          ...prev,
          vehicle: {
            ...prev.vehicle,
            tripKm: prev.vehicle.tripKm + distDeltaKm,
            sinceFillupKm: prev.vehicle.sinceFillupKm + distDeltaKm,
            odometerKm: prev.vehicle.odometerKm + distDeltaKm
          }
        }));
      }

      // Update Telemetry Snapshot
      setTelemetry((prev) => {
        let zeroTo60 = prev.zeroToSixtyMphSec;
        let zeroTo100 = prev.zeroToHundredKmhSec;
        let runSec = prev.currentAccelRunSec;
        let armed = prev.isAccelArmed;

        if (armed && sim.speedKmh >= 5 && accelStartRef.current === null) {
          accelStartRef.current = now;
        }
        if (armed && accelStartRef.current !== null) {
          runSec = (now - accelStartRef.current) / 1000;
          if (sim.speedKmh >= 96.56 && zeroTo60 === null) zeroTo60 = runSec;
          if (sim.speedKmh >= 100 && zeroTo100 === null) {
            zeroTo100 = runSec;
            armed = false;
            accelStartRef.current = null;
          }
        }

        return {
          ...prev,
          lat: prev.lat + Math.sin(sim.t * 0.12) * 0.00004,
          lon: prev.lon + Math.cos(sim.t * 0.12) * 0.00004,
          gpsSpeedKmh: sim.speedKmh,
          bearingDeg: (prev.bearingDeg + dtSec * 4) % 360,
          gx: Math.sin(sim.t * 0.9) * (sim.throttlePct / 140),
          gy: Math.cos(sim.t * 0.6) * (sim.speedKmh / 300),
          gz: 0.98 + Math.sin(sim.t * 2) * 0.04,
          estimatedHp: dyno.hp,
          estimatedKw: dyno.kw,
          estimatedTorqueNm: dyno.torqueNm,
          boostPsi,
          fuelL100km: fuel.lPer100km,
          fuelMpg: fuel.mpg,
          fuelKpl: fuel.kpl,
          co2Gkm: fuel.co2Gkm,
          zeroToSixtyMphSec: zeroTo60,
          zeroToHundredKmhSec: zeroTo100,
          currentAccelRunSec: runSec,
          isAccelArmed: armed
        };
      });

      // CAN Monitor frames
      setCanFrames(elm.generateCanFrames(dbcMessages));

      // Threshold alerts (coolant, RPM, voltage)
      for (const rule of curSettings.alerts) {
        if (!rule.enabled) continue;
        const val = nextReadings[rule.pidId]?.value;
        if (val === undefined) continue;
        const triggered = rule.operator === 'gt' ? val > rule.threshold : val < rule.threshold;
        if (triggered && (!rule.lastTriggeredAt || now - rule.lastTriggeredAt > 15000)) {
          rule.lastTriggeredAt = now;
          speak(curSettings.language === 'ar' ? rule.messageAr : rule.messageEn);
        }
      }

      // Append CSV log record when recording
      if (isLogging) {
        const vals: Record<string, number | null> = {};
        for (const p of currentPids) {
          vals[p.id] = nextReadings[p.id]?.value ?? null;
        }
        setLogRecords((prev) => [
          ...prev.slice(-1999),
          {
            gpsTime: Math.floor(now / 1000) * 1000,
            deviceTime: now,
            longitude: 46.6753 + Math.cos(sim.t * 0.12) * 0.002,
            latitude: 24.7136 + Math.sin(sim.t * 0.12) * 0.002,
            gpsSpeedMps: sim.speedKmh / 3.6,
            hdop: 0.9,
            altitude: 612,
            bearing: 45,
            gx: 0.02,
            gy: -0.01,
            gz: 0.99,
            gCalibrated: 1.0,
            values: vals
          }
        ]);
      }
    }, dtSec * 1000);

    return () => window.clearInterval(timer);
  }, [dbcMessages, isLogging, speak]);

  // Create ITorqueService AIDL instance
  const torqueService = useMemo(
    () =>
      createTorqueService({
        elm: elmRef.current,
        getPids: () => pidsRef.current,
        getActivePidIds: () => pages.find((p) => p.id === activePageId)?.widgets.map((w) => w.pidId) ?? [],
        getReadings: () => readingsRef.current,
        getSettings: () => settingsRef.current,
        getLoggedItemCount: () => logCountRef.current,
        getPidReadSpeed: () => (settingsRef.current.adapter.fasterCommunication ? 48.2 : 14.5),
        onAddCustomPids: (added) => setPids((prev) => [...prev, ...added]),
        onOverridePidValue: (pidId, val) => {
          readingsRef.current = {
            ...readingsRef.current,
            [pidId]: {
              ...(readingsRef.current[pidId] ?? {
                pidId,
                rawBytes: [],
                rawHex: 'OVR',
                minRecorded: val,
                maxRecorded: val,
                history: []
              }),
              value: val,
              timestamp: Date.now()
            }
          };
        }
      }),
    [pages, activePageId]
  );

  useEffect(() => {
    (window as unknown as { __TORQUE_AIDL__?: unknown }).__TORQUE_AIDL__ = torqueService;
  }, [torqueService]);

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleChangeScenario = (s: DrivingScenario) => {
    setScenario(s);
    elmRef.current.setScenario(s);
  };

  const handleExportLogCsv = () => {
    const csv = exportTrackLogCsv(logRecords, pids);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trackLog-${new Date().toISOString().replace(/[:.]/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sensorNumericMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const [k, v] of Object.entries(readings)) m[k] = v.value;
    return m;
  }, [readings]);

  const isAr = settings.language === 'ar';

  const navItems: { id: AppScreen; labelAr: string; labelEn: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'menu', labelAr: 'الرئيسية', labelEn: 'Hub', icon: Home },
    { id: 'realtime', labelAr: 'العدادات', labelEn: 'Gauges', icon: Gauge },
    { id: 'faults', labelAr: 'الأعطال', labelEn: 'Faults', icon: AlertTriangle },
    { id: 'pids', labelAr: 'الحساسات', labelEn: 'PIDs', icon: Search },
    { id: 'dyno', labelAr: 'الداينو', labelEn: 'Dyno', icon: Zap },
    { id: 'map', labelAr: 'الخريطة', labelEn: 'Map', icon: MapPin },
    { id: 'graphing', labelAr: 'الرسوم', labelEn: 'Graph', icon: LineChart },
    { id: 'tests', labelAr: 'الفحص', labelEn: 'Mode 06', icon: Activity },
    { id: 'adapter', labelAr: 'المحوّل', labelEn: 'ELM327', icon: Plug },
    { id: 'can_monitor', labelAr: 'CAN', labelEn: 'CAN', icon: Cpu },
    { id: 'scripts', labelAr: 'سكربتات', labelEn: 'Scripts', icon: Terminal },
    { id: 'plugins', labelAr: 'AIDL', labelEn: 'Plugins', icon: Puzzle },
    { id: 'profile', labelAr: 'السيارة', labelEn: 'Vehicle', icon: Car },
    { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings },
    { id: 'help', labelAr: 'مساعدة', labelEn: 'Help', icon: HelpCircle }
  ];

  const bottomNavIds: AppScreen[] = ['menu', 'realtime', 'faults', 'dyno', 'settings'];

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Tablet / Desktop Sidebar Rail */}
      <aside className="hidden w-56 shrink-0 flex-col border-e border-[var(--border-color)] bg-[var(--bg-panel)] p-3 md:flex">
        <div className="mb-4 flex items-center gap-2.5 px-2 pt-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 font-black text-slate-950">
            T
          </div>
          <div>
            <div className="text-sm font-extrabold leading-none text-white">Torque Pro</div>
            <div className="mt-0.5 font-mono text-[10px] text-cyan-400">v1.12.108</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setScreen(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{isAr ? item.labelAr : item.labelEn}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Automotive Status Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-panel)]/95 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold text-slate-300">{clock}</span>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              OBD ● {settings.adapter.connectionType.toUpperCase()}
            </span>
            {isLogging && (
              <span className="animate-pulse rounded-full bg-red-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-red-300">
                REC ● {logRecords.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleUpdateSettings({ language: isAr ? 'en' : 'ar' })}
              className="torque-btn rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-200"
            >
              {isAr ? 'EN' : 'عربي'}
            </button>
          </div>
        </header>

        {/* Live Voice/Threshold Alert Toast */}
        {alertBanner && (
          <div className="mx-4 mt-3 rounded-xl border border-red-500/50 bg-red-500/15 px-4 py-2.5 text-xs font-bold text-red-200">
            ⚠ {alertBanner}
          </div>
        )}

        {/* Active Screen */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-3 pt-4 pb-24 sm:px-5 md:pb-8">
          {screen === 'menu' && (
            <MainMenuScreen
              settings={settings}
              connected={elmRef.current.isConnected()}
              scenario={scenario}
              dtcCount={dtcs.length}
              telemetry={telemetry}
              plugins={plugins}
              onNavigate={setScreen}
              onChangeScenario={handleChangeScenario}
            />
          )}

          {screen === 'realtime' && (
            <RealtimeScreen
              settings={settings}
              pages={pages}
              activePageId={activePageId}
              pids={pids}
              readings={readings}
              isLogging={isLogging}
              loggedCount={logRecords.length}
              onSelectPage={setActivePageId}
              onToggleHud={() => handleUpdateSettings({ hudMirrored: !settings.hudMirrored })}
              onToggleLogging={() => setIsLogging((l) => !l)}
              onExportCsv={handleExportLogCsv}
              onResetMinMax={() => {
                const reset: Record<string, LiveReading> = {};
                for (const [k, v] of Object.entries(readingsRef.current)) {
                  reset[k] = { ...v, minRecorded: v.value, maxRecorded: v.value };
                }
                readingsRef.current = reset;
                setReadings(reset);
              }}
              onAddWidget={(w) =>
                setPages((prev) =>
                  prev.map((p) =>
                    p.id === activePageId
                      ? {
                          ...p,
                          widgets: [
                            ...p.widgets,
                            { ...w, id: `w_${Date.now()}`, order: p.widgets.length }
                          ]
                        }
                      : p
                  )
                )
              }
              onRemoveWidget={(widgetId) =>
                setPages((prev) =>
                  prev.map((p) =>
                    p.id === activePageId
                      ? { ...p, widgets: p.widgets.filter((w) => w.id !== widgetId) }
                      : p
                  )
                )
              }
              onMoveWidget={(widgetId, dir) =>
                setPages((prev) =>
                  prev.map((p) => {
                    if (p.id !== activePageId) return p;
                    const sorted = [...p.widgets].sort((a, b) => a.order - b.order);
                    const idx = sorted.findIndex((w) => w.id === widgetId);
                    const swap = idx + dir;
                    if (idx < 0 || swap < 0 || swap >= sorted.length) return p;
                    [sorted[idx], sorted[swap]] = [sorted[swap], sorted[idx]];
                    return { ...p, widgets: sorted.map((w, i) => ({ ...w, order: i })) };
                  })
                )
              }
              onUpdateWidget={(widgetId, patch: Partial<GaugeWidget>) =>
                setPages((prev) =>
                  prev.map((p) =>
                    p.id === activePageId
                      ? {
                          ...p,
                          widgets: p.widgets.map((w) => (w.id === widgetId ? { ...w, ...patch } : w))
                        }
                      : p
                  )
                )
              }
            />
          )}

          {screen === 'faults' && (
            <FaultCodesScreen
              settings={settings}
              dtcs={dtcs}
              imMonitors={imMonitors}
              milOn={milOn}
              onScan={() => {
                elmRef.current.sendRawCommand('Auto', '03');
                elmRef.current.sendRawCommand('Auto', '07');
                if (dtcs.length === 0) {
                  setDtcs(INITIAL_MOCK_DTCS);
                  setMilOn(true);
                }
              }}
              onClearFaults={() => {
                elmRef.current.sendRawCommand('Auto', '04');
                setDtcs([]);
                setMilOn(false);
                setImMonitors((prev) =>
                  prev.map((m) => (m.status === 'unsupported' ? m : { ...m, status: 'not_ready' }))
                );
              }}
            />
          )}

          {screen === 'map' && (
            <MapViewScreen
              settings={settings}
              trips={DEFAULT_TRIPS}
              telemetry={telemetry}
              onResetTrip={() =>
                handleUpdateSettings({ vehicle: { ...settings.vehicle, tripKm: 0 } })
              }
              onResetFillup={() =>
                handleUpdateSettings({ vehicle: { ...settings.vehicle, sinceFillupKm: 0 } })
              }
            />
          )}

          {screen === 'tests' && (
            <TestResultsScreen settings={settings} results={MOCK_MODE06_RESULTS} />
          )}

          {screen === 'graphing' && (
            <GraphingScreen settings={settings} pids={pids} readings={readings} />
          )}

          {screen === 'adapter' && (
            <AdapterStatusScreen
              settings={settings}
              connected={elmRef.current.isConnected()}
              protocolName={elmRef.current.getProtocolName()}
              readSpeed={settings.adapter.fasterCommunication ? 48.2 : 14.5}
              errorCount={elmRef.current.getDataErrorCount()}
              logs={elmRef.current.getCommandLogs()}
              onReconnect={() => elmRef.current.initialize(settings.adapter)}
              onSendRaw={(cmd) => elmRef.current.sendRawCommand(settings.adapter.customHeader, cmd)}
            />
          )}

          {screen === 'pids' && (
            <PidsManagerScreen
              settings={settings}
              pids={pids}
              readings={readings}
              onAddPids={(newPids) => setPids((prev) => [...prev, ...newPids])}
            />
          )}

          {screen === 'dyno' && (
            <DynoPerformanceScreen
              settings={settings}
              telemetry={telemetry}
              speedKmh={readings['010D']?.value ?? 0}
              rpm={readings['010C']?.value ?? 0}
              onArmAccel={() => {
                accelStartRef.current = null;
                setTelemetry((prev) => ({
                  ...prev,
                  isAccelArmed: true,
                  zeroToSixtyMphSec: null,
                  zeroToHundredKmhSec: null,
                  currentAccelRunSec: 0
                }));
              }}
            />
          )}

          {screen === 'can_monitor' && (
            <CanMonitorScreen
              settings={settings}
              frames={canFrames}
              dbcMessages={dbcMessages}
              onImportDbc={setDbcMessages}
            />
          )}

          {screen === 'scripts' && (
            <ScriptsScreen
              settings={settings}
              scripts={scripts}
              sensors={sensorNumericMap}
              onUpdateScript={(id, patch) =>
                setScripts((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
              }
              onSpeech={speak}
              onSendObd={(cmd) => elmRef.current.sendRawCommand('Auto', cmd)}
            />
          )}

          {screen === 'plugins' && (
            <PluginsAidlScreen
              settings={settings}
              plugins={plugins}
              service={torqueService}
              onTogglePlugin={(id) =>
                setPlugins((prev) =>
                  prev.map((p) => (p.id === id ? { ...p, installed: !p.installed } : p))
                )
              }
            />
          )}

          {screen === 'settings' && (
            <SettingsScreen
              settings={settings}
              onUpdate={handleUpdateSettings}
              onTestVoice={() =>
                speak(
                  isAr
                    ? 'اختبار التنبيه الصوتي لتطبيق Torque Pro يعمل بنجاح.'
                    : 'Torque Pro voice alert test succeeded.'
                )
              }
              onReopenOnboarding={() => handleUpdateSettings({ onboardingCompleted: false })}
            />
          )}

          {screen === 'profile' && (
            <VehicleProfileScreen
              settings={settings}
              onUpdateVehicle={(vPatch) =>
                handleUpdateSettings({ vehicle: { ...settings.vehicle, ...vPatch } })
              }
            />
          )}

          {screen === 'help' && <HelpScreen settings={settings} />}
        </main>

        {/* Mobile Phone Bottom Navigation Bar */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--border-color)] bg-[var(--bg-panel)]/95 px-2 py-2 backdrop-blur-md md:hidden">
          {bottomNavIds.map((id) => {
            const item = navItems.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = screen === id;
            return (
              <button
                key={id}
                onClick={() => setScreen(id)}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-bold ${
                  active ? 'text-cyan-400' : 'text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{isAr ? item.labelAr : item.labelEn}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Onboarding Wizard (UX Improvement #1) */}
      {!settings.onboardingCompleted && (
        <OnboardingWizard settings={settings} onComplete={handleUpdateSettings} />
      )}
    </div>
  );
};

export default App;
