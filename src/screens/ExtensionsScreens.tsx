import React, { useState } from 'react';
import {
  Car,
  CheckCircle2,
  HelpCircle,
  Play,
  Puzzle,
  Settings,
  ShieldCheck,
  Terminal,
  Volume2
} from 'lucide-react';
import type { ITorqueServiceContract } from '../core/aidlService';
import { ALLOWED_JAVA_CLASSES, ALLOWED_TORQUE_APIS, runScriptHook } from '../core/scriptingSandbox';
import { buildWebLoggingQuery } from '../core/telemetry';
import type {
  AppSettings,
  PluginItem,
  ThemeId,
  TorqueScript,
  UnitSystem
} from '../types/torque';

/* ---------------- SCRIPTING SANDBOX (Module 6) ---------------- */
export const ScriptsScreen: React.FC<{
  settings: AppSettings;
  scripts: TorqueScript[];
  sensors: Record<string, number>;
  onUpdateScript: (id: string, patch: Partial<TorqueScript>) => void;
  onSpeech: (text: string) => void;
  onSendObd: (cmd: string) => string;
}> = ({ settings, scripts, sensors, onUpdateScript, onSpeech, onSendObd }) => {
  const isAr = settings.language === 'ar';
  const [selectedId, setSelectedId] = useState(scripts[0]?.id ?? '');
  const script = scripts.find((s) => s.id === selectedId) ?? scripts[0];

  const exec = (hook: 'onInit' | 'onOBDConnected' | 'main' | 'onSensorRead' | 'stop') => {
    if (!script) return;
    const res = runScriptHook(script, hook, {
      sensors,
      vehicle: settings.vehicle,
      onSpeech,
      sendObd: onSendObd
    });
    onUpdateScript(script.id, {
      lastOutput: res.output,
      lastError: res.error,
      lastRunAt: Date.now()
    });
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card p-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
          <Terminal className="h-5 w-5 text-cyan-400" />
          {isAr ? 'محرك السكربتات المعزول (Scripting Sandbox)' : 'Torque Scripting Sandbox'}
        </h2>
        <p className="text-xs text-slate-400">
          {isAr
            ? 'يدعم CoreScripts وPushButton بمهلة 1000ms لدالتَي onInit/stop وقائمة بيضاء للأصناف.'
            : 'Isolated CoreScripts & PushButton engine with 1000ms timeout and strict API whitelist.'}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ALLOWED_TORQUE_APIS.map((api) => (
            <span key={api} className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
              {api}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-2">
          {scripts.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              className={`gauge-card w-full p-3 text-start ${s.id === script?.id ? 'border-cyan-400' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">{s.header.scriptTitle}</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-cyan-300">
                  {s.type}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{s.header.scriptDescription}</p>
            </button>
          ))}
          <div className="gauge-card p-3 text-[11px] text-slate-400">
            <div className="mb-1 flex items-center gap-1 font-bold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isAr ? 'الأصناف المسموحة (Java Whitelist):' : 'Allowed Java Classes:'}
            </div>
            <div className="font-mono text-[10px] leading-relaxed">{ALLOWED_JAVA_CLASSES.join(', ')}</div>
          </div>
        </div>

        {script && (
          <div className="gauge-card space-y-3 p-4 lg:col-span-2">
            <div className="flex flex-wrap gap-1.5">
              {(['onInit', 'onOBDConnected', 'main', 'onSensorRead', 'stop'] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => exec(h)}
                  className="torque-btn flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono text-xs text-cyan-300"
                >
                  <Play className="h-3 w-3" />
                  {h}()
                </button>
              ))}
            </div>
            <textarea
              value={script.code}
              onChange={(e) => onUpdateScript(script.id, { code: e.target.value })}
              rows={12}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200 outline-none focus:border-cyan-400"
            />
            {script.lastError && (
              <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-2.5 font-mono text-xs text-red-300">
                {script.lastError}
              </div>
            )}
            <div className="rounded-xl bg-slate-950 p-3 font-mono text-xs text-emerald-300">
              <div className="mb-1 text-[10px] uppercase text-slate-500">Console Output</div>
              {script.lastOutput.length === 0 ? (
                <span className="text-slate-500">—</span>
              ) : (
                script.lastOutput.map((line, i) => <div key={i}>{line}</div>)
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- PLUGINS & AIDL API (Module 5) ---------------- */
export const PluginsAidlScreen: React.FC<{
  settings: AppSettings;
  plugins: PluginItem[];
  service: ITorqueServiceContract;
  onTogglePlugin: (id: string) => void;
}> = ({ settings, plugins, service, onTogglePlugin }) => {
  const isAr = settings.language === 'ar';
  const [apiOutput, setApiOutput] = useState<string>('');

  const callApi = (label: string, fn: () => unknown) => {
    try {
      const res = fn();
      setApiOutput(`// ${label}\n${JSON.stringify(res, null, 2)}`);
    } catch (e) {
      setApiOutput(`Error: ${String(e)}`);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card p-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
          <Puzzle className="h-5 w-5 text-cyan-400" />
          {isAr ? 'الإضافات وواجهة AIDL API (ITorqueService)' : 'Plugins & ITorqueService AIDL API'}
        </h2>
        <p className="text-xs text-slate-400">org.prowl.torque.remote · API v{service.getVersion()}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {plugins.map((p) => (
          <div key={p.id} className="gauge-card flex flex-col justify-between gap-3 p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{p.name}</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-cyan-300">{p.price}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{isAr ? p.descriptionAr : p.descriptionEn}</p>
            </div>
            <button
              onClick={() => onTogglePlugin(p.id)}
              className={`rounded-xl py-2 text-xs font-bold ${
                p.installed
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'torque-btn-primary'
              }`}
            >
              {p.installed ? (isAr ? 'مثبّت ✓ (إزالة)' : 'Installed ✓ (Remove)') : isAr ? 'تثبيت الإضافة' : 'Install Plugin'}
            </button>
          </div>
        ))}
      </div>

      {/* Interactive ITorqueService Method Tester */}
      <div className="gauge-card space-y-3 p-4">
        <h3 className="text-sm font-bold text-cyan-300">
          {isAr ? 'مُختبر دوال ITorqueService.aidl الحية' : 'Live ITorqueService.aidl Method Tester'}
        </h3>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => callApi('getVersion()', () => service.getVersion())} className="torque-btn rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-200">getVersion()</button>
          <button onClick={() => callApi('getProtocolName()', () => service.getProtocolName())} className="torque-btn rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-200">getProtocolName()</button>
          <button onClick={() => callApi('listActivePIDs()', () => service.listActivePIDs())} className="torque-btn rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-200">listActivePIDs()</button>
          <button onClick={() => callApi('getPIDValues(["010C","010D","0105"])', () => service.getPIDValues(['010C', '010D', '0105']))} className="torque-btn rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-200">getPIDValues()</button>
          <button onClick={() => callApi('getVehicleProfileInformation()', () => service.getVehicleProfileInformation())} className="torque-btn rounded-lg px-2.5 py-1.5 font-mono text-xs text-slate-200">getVehicleProfileInformation()</button>
          <button onClick={() => callApi('requestExclusiveLock("DemoPlugin")', () => service.requestExclusiveLock('DemoPlugin'))} className="torque-btn rounded-lg px-2.5 py-1.5 font-mono text-xs text-amber-300">requestExclusiveLock()</button>
          <button onClick={() => callApi('releaseExclusiveLock("DemoPlugin")', () => service.releaseExclusiveLock('DemoPlugin', true))} className="torque-btn rounded-lg px-2.5 py-1.5 font-mono text-xs text-emerald-300">releaseExclusiveLock()</button>
        </div>
        <pre className="max-h-48 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-xs text-emerald-300">
          {apiOutput || '// Click any AIDL method above to inspect live return value'}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- SETTINGS TREE ---------------- */
export const SettingsScreen: React.FC<{
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onTestVoice: () => void;
  onReopenOnboarding: () => void;
}> = ({ settings, onUpdate, onTestVoice, onReopenOnboarding }) => {
  const isAr = settings.language === 'ar';
  const webQueryPreview = buildWebLoggingQuery(
    settings.logging.webLoggingEmail,
    '8',
    'demo-session',
    Date.now(),
    { c: 2450, d: 84, '05': 91 }
  );

  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card flex flex-wrap items-center justify-between gap-2 p-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
          <Settings className="h-5 w-5 text-cyan-400" />
          {isAr ? 'الإعدادات الكاملة (Settings)' : 'Settings'}
        </h2>
        <button onClick={onReopenOnboarding} className="torque-btn rounded-lg px-3 py-1.5 text-xs text-cyan-300">
          {isAr ? 'إعادة معالج الإعداد الأولي' : 'Run Setup Wizard'}
        </button>
      </div>

      {/* Language & Themes */}
      <div className="gauge-card grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-bold text-white">{isAr ? 'اللغة والاتجاه' : 'Language & RTL'}</h3>
          <div className="flex gap-2">
            <button
              onClick={() => onUpdate({ language: 'ar' })}
              className={`flex-1 rounded-xl border py-2 text-xs font-bold ${settings.language === 'ar' ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 bg-slate-900 text-slate-300'}`}
            >
              العربية (RTL)
            </button>
            <button
              onClick={() => onUpdate({ language: 'en' })}
              className={`flex-1 rounded-xl border py-2 text-xs font-bold ${settings.language === 'en' ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 bg-slate-900 text-slate-300'}`}
            >
              English (LTR)
            </button>
          </div>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-bold text-white">{isAr ? 'السمات والألوان (Themes)' : 'Themes'}</h3>
          <div className="flex flex-wrap gap-1.5">
            {(['obsidian', 'cobalt', 'carbon', 'amber_night', 'hud_green'] as ThemeId[]).map((t) => (
              <button
                key={t}
                onClick={() => onUpdate({ theme: t })}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold capitalize ${
                  settings.theme === t ? 'border-cyan-400 bg-cyan-500/20 text-white' : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {t.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Unified Units (UX Improvement #2) */}
      <div className="gauge-card space-y-3 p-4">
        <h3 className="text-sm font-bold text-cyan-300">
          {isAr ? 'نظام الوحدات الموحد (Metric / Imperial / Custom)' : 'Unified Unit System'}
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {(['metric', 'imperial', 'custom'] as UnitSystem[]).map((u) => (
            <button
              key={u}
              onClick={() => onUpdate({ unitSystem: u })}
              className={`rounded-xl border py-2 text-xs font-bold uppercase ${
                settings.unitSystem === u ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      {/* OBD2 Adapter Settings */}
      <div className="gauge-card space-y-3 p-4">
        <h3 className="text-sm font-bold text-white">{isAr ? 'إعدادات محول OBD2 (ELM327)' : 'OBD2 Adapter Settings'}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex items-center justify-between rounded-xl bg-slate-950 px-3 py-2.5 text-xs">
            <span>{isAr ? 'اتصال أسرع (Faster communication)' : 'Faster communication'}</span>
            <input
              type="checkbox"
              checked={settings.adapter.fasterCommunication}
              onChange={(e) => onUpdate({ adapter: { ...settings.adapter, fasterCommunication: e.target.checked } })}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl bg-slate-950 px-3 py-2.5 text-xs">
            <span>{isAr ? 'تعطيل الضبط التلقائي (Slow mode)' : 'Disable ELM327 auto timing (Slow mode)'}</span>
            <input
              type="checkbox"
              checked={settings.adapter.disableAutoTiming}
              onChange={(e) => onUpdate({ adapter: { ...settings.adapter, disableAutoTiming: e.target.checked } })}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl bg-slate-950 px-3 py-2.5 text-xs">
            <span>{isAr ? 'حلول المحولات المقلدة (Clone workarounds)' : 'ELM327 Clone workarounds'}</span>
            <input
              type="checkbox"
              checked={settings.adapter.cloneWorkarounds}
              onChange={(e) => onUpdate({ adapter: { ...settings.adapter, cloneWorkarounds: e.target.checked } })}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl bg-slate-950 px-3 py-2.5 text-xs">
            <span>{isAr ? 'إبقاء الشاشة مضاءة' : 'Keep screen awake'}</span>
            <input
              type="checkbox"
              checked={settings.keepScreenOn}
              onChange={(e) => onUpdate({ keepScreenOn: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
        </div>
      </div>

      {/* Voice / TTS Alerts */}
      <div className="gauge-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Volume2 className="h-4 w-4 text-cyan-400" />
            {isAr ? 'التنبيهات الصوتية (TTS Voice Alerts)' : 'Voice / TTS Alerts'}
          </h3>
          <p className="text-xs text-slate-400">
            {isAr ? 'تحذير منطوق عند ارتفاع الحرارة أو RPM أو انخفاض البطارية.' : 'Spoken warnings for coolant temp, RPM redline & voltage.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onTestVoice} className="torque-btn rounded-lg px-3 py-1.5 text-xs text-cyan-300">
            {isAr ? 'تجربة الصوت' : 'Test Voice'}
          </button>
          <input
            type="checkbox"
            checked={settings.voiceAlertsEnabled}
            onChange={(e) => onUpdate({ voiceAlertsEnabled: e.target.checked })}
            className="h-4 w-4 accent-cyan-400"
          />
        </div>
      </div>

      {/* Web Logging Preview */}
      <div className="gauge-card space-y-2 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">{isAr ? 'الرفع إلى الويب (Web Logging HTTP Query)' : 'Web Logging Configuration'}</h3>
          <input
            type="checkbox"
            checked={settings.logging.webLoggingEnabled}
            onChange={(e) => onUpdate({ logging: { ...settings.logging, webLoggingEnabled: e.target.checked } })}
            className="h-4 w-4 accent-cyan-400"
          />
        </div>
        <div className="break-all rounded-lg bg-slate-950 p-2.5 font-mono text-[10px] text-slate-400">
          GET {settings.logging.webLoggingUrl}?{webQueryPreview}
        </div>
      </div>
    </div>
  );
};

/* ---------------- VEHICLE PROFILE (All 12 Fields from PDF p.11) ---------------- */
export const VehicleProfileScreen: React.FC<{
  settings: AppSettings;
  onUpdateVehicle: (patch: Partial<AppSettings['vehicle']>) => void;
}> = ({ settings, onUpdateVehicle }) => {
  const isAr = settings.language === 'ar';
  const v = settings.vehicle;

  const numField = (labelAr: string, labelEn: string, key: keyof AppSettings['vehicle'], step = '1') => (
    <label className="block space-y-1 text-xs">
      <span className="text-slate-400">{isAr ? labelAr : labelEn}</span>
      <input
        type="number"
        step={step}
        value={v[key] as number}
        onChange={(e) => onUpdateVehicle({ [key]: parseFloat(e.target.value) || 0 })}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-cyan-400"
      />
    </label>
  );

  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card p-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
          <Car className="h-5 w-5 text-cyan-400" />
          {isAr ? 'ملف السيارة (Vehicle Profile — 12 حقلاً)' : 'Vehicle Profile'}
        </h2>
        <p className="text-xs text-slate-400">
          {isAr ? 'تُغذّي هذه القيم معادلات الداينو والوقود والتيربو والانبعاثات.' : 'Feeds Virtual Dyno, fuel economy, boost & CO2 calculations.'}
        </p>
      </div>

      <div className="gauge-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block space-y-1 text-xs">
          <span className="text-slate-400">{isAr ? 'اسم الملف (Profile Name)' : 'Profile Name'}</span>
          <input
            value={v.name}
            onChange={(e) => onUpdateVehicle({ name: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="text-slate-400">{isAr ? 'نوع الوقود (Fuel Type)' : 'Fuel Type'}</span>
          <select
            value={v.fuelType}
            onChange={(e) => onUpdateVehicle({ fuelType: e.target.value as AppSettings['vehicle']['fuelType'] })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
          >
            <option value="petrol">Petrol</option>
            <option value="diesel">Diesel</option>
            <option value="e85">E85</option>
            <option value="hybrid">Hybrid</option>
          </select>
        </label>
        {numField('سعة المحرك (لتر)', 'Engine Displacement (L)', 'displacementL', '0.1')}
        {numField('الوزن الكلي (كجم)', 'Total Vehicle Weight (kg)', 'totalWeightKg')}
        {numField('سعة خزان الوقود (لتر)', 'Fuel Tank Capacity (L)', 'fuelTankCapacityL')}
        {numField('الحد الأقصى للعداد (Max RPM)', 'Max RPM Dial', 'maxRpmDial', '100')}
        {numField('سعر الوقود / لتر', 'Fuel Cost / L', 'fuelCostPerL', '0.01')}
        {numField('معايرة الوقود (MPG Trim %)', 'MPG Trim (%)', 'mpgTrim', '0.5')}
        {numField('معايرة التيربو (Boost Adj psi)', 'Boost Adjustment (psi)', 'boostAdjustmentPsi', '0.1')}
        {numField('الكفاءة الحجمية (VE %)', 'Volumetric Efficiency (%)', 'volumetricEfficiencyPct')}
        {numField('المسافة منذ التعبئة (كم)', 'Since Fill-up (km)', 'sinceFillupKm', '0.1')}
        {numField('المسافة المتراكمة (Odometer كم)', 'Accumulated Distance / Odometer (km)', 'odometerKm')}
      </div>
    </div>
  );
};

/* ---------------- HELP & CONTEXTUAL GUIDE (UX #5) ---------------- */
export const HelpScreen: React.FC<{ settings: AppSettings }> = ({ settings }) => {
  const isAr = settings.language === 'ar';
  const items = [
    {
      ar: 'معالج الإعداد الأولي (Onboarding Wizard): يقودك لاختيار المحوّل وملف السيارة والوحدات في دقيقة واحدة.',
      en: 'Onboarding Wizard: Guides you through adapter, vehicle profile, and unified units setup.'
    },
    {
      ar: 'نظام وحدات موحد (Metric / Imperial / Custom): يحل مشكلة خلط الوحدات المتري والإمبراطوري في النسخة الأصلية.',
      en: 'Unified Unit System: Fixes the confusing mixed Metric/Imperial toggles.'
    },
    {
      ar: 'بحث فوري في قائمة PIDs مع تصفية بالفئات والحساسات المدعومة فعلياً من ECU فقط.',
      en: 'Instant PID Search with Category & ECU-Supported filters (addressing 1.12.109 goals).'
    },
    {
      ar: 'فصل واضح بين عداد الرحلة (Trip) وعداد الخزان منذ التعبئة (Since Fill-up) والعداد الكلي (Odometer).',
      en: 'Clear separation between Trip, Since Fill-up, and total Odometer.'
    },
    {
      ar: 'توجيهات APK للأجهزة اللوحية والهواتف: المشروع جاهز عبر Capacitor Android لإنتاج APK يدعم الهواتف والأجهزة اللوحية.',
      en: 'Android APK ready via Capacitor for both phones and tablets.'
    }
  ];

  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card p-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
          <HelpCircle className="h-5 w-5 text-cyan-400" />
          {isAr ? 'المساعدة والتوثيق السياقي المدمج' : 'Contextual Help & Documentation'}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Torque Pro (OBD 2 &amp; Car) v1.12.108 — Built strictly from the engineering specification report.
        </p>
      </div>
      <div className="space-y-2.5">
        {items.map((it, i) => (
          <div key={i} className="gauge-card flex items-start gap-3 p-4 text-sm text-slate-200">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <span>{isAr ? it.ar : it.en}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
