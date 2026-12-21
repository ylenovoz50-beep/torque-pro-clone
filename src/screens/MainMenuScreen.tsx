import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Cpu,
  Gauge,
  HelpCircle,
  LineChart,
  MapPin,
  Plug,
  Puzzle,
  Search,
  Settings,
  Terminal,
  Wrench,
  Zap,
  Car
} from 'lucide-react';
import type { AppScreen, AppSettings, DrivingScenario, PluginItem, TelemetrySnapshot } from '../types/torque';

interface MainMenuProps {
  settings: AppSettings;
  connected: boolean;
  scenario: DrivingScenario;
  dtcCount: number;
  telemetry: TelemetrySnapshot;
  plugins: PluginItem[];
  onNavigate: (screen: AppScreen) => void;
  onChangeScenario: (s: DrivingScenario) => void;
}

export const MainMenuScreen: React.FC<MainMenuProps> = ({
  settings,
  connected,
  scenario,
  dtcCount,
  telemetry,
  plugins,
  onNavigate,
  onChangeScenario
}) => {
  const isAr = settings.language === 'ar';

  const primaryItems: {
    id: AppScreen;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
    color: string;
    icon: React.FC<{ className?: string }>;
    badge?: string;
  }[] = [
    {
      id: 'realtime',
      titleAr: 'المعلومات اللحظية (Realtime Information)',
      titleEn: 'Realtime Information',
      descAr: 'لوحة عدادات قابلة للتخصيص بالكامل مع HUD',
      descEn: 'Customizable gauge dashboard & HUD mode',
      color: 'from-cyan-500/25 to-blue-600/15 border-cyan-500/40 text-cyan-300',
      icon: Gauge
    },
    {
      id: 'faults',
      titleAr: 'أكواد الأعطال (Fault Codes)',
      titleEn: 'Fault Codes',
      descAr: 'فحص Mode 03/07 ومسح Mode 04 وجاهزية I/M',
      descEn: 'Scan, Freeze Frame, Clear DTCs & I/M Readiness',
      color: 'from-amber-500/25 to-orange-600/15 border-amber-500/40 text-amber-300',
      icon: AlertTriangle,
      badge: dtcCount > 0 ? String(dtcCount) : undefined
    },
    {
      id: 'map',
      titleAr: 'عرض الخريطة والرحلات (Map View)',
      titleEn: 'Map View',
      descAr: 'سجل المسارات GPS وتصدير CSV/KML',
      descEn: 'Trip history, GPS compass & CSV/KML export',
      color: 'from-emerald-500/25 to-teal-600/15 border-emerald-500/40 text-emerald-300',
      icon: MapPin
    },
    {
      id: 'tests',
      titleAr: 'نتائج الفحص (Test Results)',
      titleEn: 'Test Results (Mode 06)',
      descAr: 'فحص مكونات المحرك وحساسات الأكسجين',
      descEn: 'Component & O2 sensor monitor tests',
      color: 'from-indigo-500/25 to-violet-600/15 border-indigo-500/40 text-indigo-300',
      icon: Activity
    },
    {
      id: 'graphing',
      titleAr: 'الرسوم البيانية (Graphing)',
      titleEn: 'Graphing',
      descAr: 'مقارنة عدة حساسات لحظياً على مخطط واحد',
      descEn: 'Multi-sensor real-time live charting',
      color: 'from-sky-500/25 to-blue-600/15 border-sky-500/40 text-sky-300',
      icon: LineChart
    },
    {
      id: 'adapter',
      titleAr: 'حالة المحوّل (Adapter Status)',
      titleEn: 'Adapter Status',
      descAr: 'تشخيص ELM327 وسجل أوامر AT والبروتوكول',
      descEn: 'ELM327 status, AT init log & raw console',
      color: 'from-fuchsia-500/25 to-purple-600/15 border-fuchsia-500/40 text-fuchsia-300',
      icon: Plug
    },
    {
      id: 'help',
      titleAr: 'المساعدة / الإضافات (Help / Get Plugins)',
      titleEn: 'Help / Get Plugins',
      descAr: 'دليل الاستخدام السياقي وتصفح الإضافات',
      descEn: 'Contextual guides & supported plugins',
      color: 'from-slate-500/25 to-slate-700/15 border-slate-500/40 text-slate-300',
      icon: HelpCircle
    }
  ];

  const advancedItems: {
    id: AppScreen;
    labelAr: string;
    labelEn: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'pids', labelAr: 'الحساسات وCSV', labelEn: 'PIDs & CSV', icon: Search },
    { id: 'dyno', labelAr: 'الداينو والتسارع', labelEn: 'Dyno & 0-100', icon: Zap },
    { id: 'can_monitor', labelAr: 'مراقبة CAN/DBC', labelEn: 'CAN / DBC', icon: Cpu },
    { id: 'scripts', labelAr: 'محرك السكربتات', labelEn: 'Scripts', icon: Terminal },
    { id: 'plugins', labelAr: 'واجهة AIDL API', labelEn: 'AIDL API', icon: Puzzle },
    { id: 'profile', labelAr: 'ملف السيارة', labelEn: 'Vehicle Profile', icon: Car },
    { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings }
  ];

  const installedPlugins = useMemo(() => plugins.filter((p) => p.installed), [plugins]);
  const scenarios: { id: DrivingScenario; ar: string; en: string }[] = [
    { id: 'idle', ar: 'خمول (Idle)', en: 'Idle' },
    { id: 'city', ar: 'مدينة (City)', en: 'City' },
    { id: 'highway', ar: 'سريع (Highway)', en: 'Highway' },
    { id: 'sport', ar: 'رياضي (Sport)', en: 'Sport' },
    { id: 'fault_demo', ar: 'عرض أعطال', en: 'Fault Demo' }
  ];

  return (
    <div className="space-y-5 pb-8">
      {/* Compact Hero Status */}
      <div className="gauge-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                connected ? 'bg-emerald-400 shadow-[0_0_10px_#10b981]' : 'bg-red-500'
              }`}
            />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {connected
                ? isAr
                  ? 'متصل بمحول ELM327 (ISO 15765-4 CAN)'
                  : 'Connected to ELM327 (ISO 15765-4 CAN)'
                : isAr
                ? 'غير متصل'
                : 'Disconnected'}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            Torque Pro <span className="text-sm font-semibold text-cyan-400">v1.12.108</span>
          </h1>
          <p className="text-xs text-slate-400">
            {settings.vehicle.name} · {settings.vehicle.displacementL}L {settings.vehicle.fuelType.toUpperCase()} ·{' '}
            {isAr ? `العداد الكلي: ${Math.round(settings.vehicle.odometerKm).toLocaleString()} كم` : `Odo: ${Math.round(settings.vehicle.odometerKm).toLocaleString()} km`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 px-3 py-1.5 text-center">
            <div className="text-[10px] text-slate-400">{isAr ? 'الرحلة' : 'Trip'}</div>
            <div className="tabular-nums font-mono text-sm font-bold text-cyan-300">
              {settings.vehicle.tripKm.toFixed(1)} km
            </div>
          </div>
          <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 px-3 py-1.5 text-center">
            <div className="text-[10px] text-slate-400">{isAr ? 'منذ التعبئة' : 'Fill-up'}</div>
            <div className="tabular-nums font-mono text-sm font-bold text-emerald-300">
              {settings.vehicle.sinceFillupKm.toFixed(1)} km
            </div>
          </div>
          <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 px-3 py-1.5 text-center">
            <div className="text-[10px] text-slate-400">CO₂</div>
            <div className="tabular-nums font-mono text-sm font-bold text-amber-300">
              {telemetry.co2Gkm} g/km
            </div>
          </div>
        </div>
      </div>

      {/* Simulation Scenario Switcher */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5">
        <span className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
          <Wrench className="h-3.5 w-3.5" />
          {isAr ? 'سيناريو المحاكاة:' : 'Mock Drive Mode:'}
        </span>
        {scenarios.map((sc) => (
          <button
            key={sc.id}
            onClick={() => onChangeScenario(sc.id)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              scenario === sc.id
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {isAr ? sc.ar : sc.en}
          </button>
        ))}
      </div>

      {/* Main 7 Torque Pro Hub Cards (Responsive Phone 1-col / Tablet 2-3 col) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`group flex items-center gap-4 rounded-2xl border bg-gradient-to-br p-4 text-start transition hover:scale-[1.01] ${item.color}`}
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/35 ring-1 ring-white/10">
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-extrabold text-white">
                    {isAr ? item.titleAr : item.titleEn}
                  </span>
                  {item.badge && (
                    <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-300/80">
                  {isAr ? item.descAr : item.descEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Advanced Modules Quick Grid */}
      <div>
        <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
          {isAr ? 'الوحدات الهندسية المتقدمة' : 'Advanced Engineering Modules'}
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {advancedItems.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => onNavigate(m.id)}
                className="torque-btn flex flex-col items-center justify-center gap-2 rounded-xl p-3 text-center"
              >
                <Icon className="h-5 w-5 text-cyan-400" />
                <span className="text-xs font-semibold text-slate-200">
                  {isAr ? m.labelAr : m.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Installed Plugins Row (like TorqueScan in main menu per report section 3.1) */}
      {installedPlugins.length > 0 && (
        <div className="gauge-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-300">
              {isAr ? 'الإضافات المثبّتة (Plugins)' : 'Installed Plugins'}
            </h3>
            <button onClick={() => onNavigate('plugins')} className="text-xs font-semibold text-cyan-400 hover:underline">
              {isAr ? 'إدارة الإضافات' : 'Manage'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {installedPlugins.map((p) => (
              <button
                key={p.id}
                onClick={() => onNavigate('plugins')}
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300"
              >
                {p.name} · v{p.version}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
