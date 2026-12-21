import React, { useMemo, useState } from 'react';
import {
  Cpu,
  Download,
  Gauge,
  Plus,
  Search,
  Upload,
  Zap
} from 'lucide-react';
import { validateEquation } from '../core/equationParser';
import { exportPidsToCsv, importCustomPidsFromCsv } from '../core/pidDatabase';
import { DEFAULT_DBC_SAMPLE, parseDbcFile } from '../core/elm327';
import type {
  AppSettings,
  CANFrame,
  DBCMessage,
  LiveReading,
  PIDCategory,
  PIDDefinition,
  TelemetrySnapshot
} from '../types/torque';

/* ---------------- PIDS & CSV MANAGER (UX #3: Instant Search + Category + ECU-Only) ---------------- */
export const PidsManagerScreen: React.FC<{
  settings: AppSettings;
  pids: PIDDefinition[];
  readings: Record<string, LiveReading>;
  onAddPids: (newPids: PIDDefinition[]) => void;
}> = ({ settings, pids, readings, onAddPids }) => {
  const isAr = settings.language === 'ar';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PIDCategory | 'all'>('all');
  const [ecuOnly, setEcuOnly] = useState(false);
  const [csvText, setCsvText] = useState(
    'Name,ShortName,ModeAndPID,Equation,Min Value,Max Value,Units,Header\nCoolant Custom,CoolC,0105,A-40,-40,140,°C,Auto\nBattery Volt Custom,BattV,0142,((A*256)+B)/1000,9,16,V,Auto'
  );
  const [csvMsg, setCsvMsg] = useState<string | null>(null);
  const [testEq, setTestEq] = useState('((A*256)+B)/4');
  const eqValidation = useMemo(() => validateEquation(testEq), [testEq]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pids.filter((p) => {
      if (ecuOnly && !p.ecuSupported) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.nameAr.includes(q) ||
        p.shortName.toLowerCase().includes(q) ||
        p.modeAndPid.toLowerCase().includes(q)
      );
    });
  }, [pids, query, category, ecuOnly]);

  const handleImportCsv = () => {
    const res = importCustomPidsFromCsv(csvText);
    if (res.pids.length > 0) {
      onAddPids(res.pids);
      setCsvMsg(
        isAr
          ? `تم استيراد ${res.pids.length} حساس بنجاح${res.errors.length ? ` (أخطاء: ${res.errors.length})` : ''}.`
          : `Imported ${res.pids.length} custom PID(s).`
      );
    } else {
      setCsvMsg(res.errors.join(' | ') || (isAr ? 'لا توجد بيانات صالحة.' : 'No valid PIDs found.'));
    }
  };

  const handleExportCsv = () => {
    const csv = exportPidsToCsv(pids);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'torque-extended-pids.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const categories: { id: PIDCategory | 'all'; label: string }[] = [
    { id: 'all', label: isAr ? 'الكل' : 'All' },
    { id: 'engine', label: isAr ? 'المحرك' : 'Engine' },
    { id: 'speed', label: isAr ? 'السرعة' : 'Speed' },
    { id: 'temperature', label: isAr ? 'الحرارة' : 'Temp' },
    { id: 'fuel', label: isAr ? 'الوقود' : 'Fuel' },
    { id: 'air_turbo', label: isAr ? 'الهواء/التيربو' : 'Air/Boost' },
    { id: 'oxygen', label: 'O2' },
    { id: 'electrical', label: isAr ? 'الكهرباء' : 'Electrical' },
    { id: 'transmission', label: isAr ? 'القير' : 'Trans' },
    { id: 'custom', label: isAr ? 'مخصص' : 'Custom' }
  ];

  return (
    <div className="space-y-4 pb-8">
      {/* Search & Filter Bar */}
      <div className="gauge-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              {isAr ? 'إدارة الحساسات وPIDs المخصصة (CSV)' : 'PIDs & Custom Sensors Manager'}
            </h2>
            <p className="text-xs text-slate-400">
              {isAr
                ? `إجمالي الحساسات: ${pids.length} — مع بحث فوري وتصفية بالفئات والمدعومة من ECU`
                : `Total PIDs: ${pids.length} — instant search, category filter & ECU-supported filter`}
            </p>
          </div>
          <button onClick={handleExportCsv} className="torque-btn flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs text-cyan-300">
            <Download className="h-4 w-4" />
            {isAr ? 'تصدير CSV' : 'Export CSV'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? 'بحث فوري باسم الحساس أو Mode/PID...' : 'Instant search by name or PID...'}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pe-3 ps-9 text-sm text-white outline-none focus:border-cyan-400"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200">
            <input
              type="checkbox"
              checked={ecuOnly}
              onChange={(e) => setEcuOnly(e.target.checked)}
              className="accent-cyan-400"
            />
            {isAr ? 'المدعومة من ECU فقط' : 'ECU-Supported Only'}
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                category === c.id ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filtered PID Table */}
      <div className="gauge-card overflow-x-auto p-2">
        <table className="w-full min-w-[600px] text-start text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="p-2 text-start">{isAr ? 'الحساس' : 'Name'}</th>
              <th className="p-2 text-start">Mode/PID</th>
              <th className="p-2 text-start">{isAr ? 'المعادلة' : 'Equation'}</th>
              <th className="p-2 text-start">{isAr ? 'القيمة' : 'Live Value'}</th>
              <th className="p-2 text-start">Header</th>
              <th className="p-2 text-start">ECU</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const val = readings[p.id]?.value ?? 0;
              return (
                <tr key={p.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                  <td className="p-2 font-semibold text-white">
                    {isAr ? p.nameAr : p.name}
                    <span className="ms-1.5 text-[10px] text-slate-500">{p.shortName}</span>
                  </td>
                  <td className="p-2 font-mono text-cyan-300">{p.modeAndPid}</td>
                  <td className="p-2 font-mono text-slate-300">{p.equation}</td>
                  <td className="p-2 font-mono font-bold text-emerald-300">
                    {val.toFixed(p.decimals ?? 1)} {p.units}
                  </td>
                  <td className="p-2 font-mono text-slate-400">{p.header}</td>
                  <td className="p-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        p.ecuSupported ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {p.ecuSupported ? 'YES' : 'NO'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Equation Tester */}
      <div className="gauge-card space-y-2 p-4">
        <h3 className="text-sm font-bold text-cyan-300">
          {isAr ? 'مُختبر محلل المعادلات (Torque Equation Parser)' : 'Equation Parser Live Tester'}
        </h3>
        <input
          value={testEq}
          onChange={(e) => setTestEq(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-cyan-300 outline-none focus:border-cyan-400"
          placeholder="((A*256)+B)/4  or  Signed(A)  or  {A:3}  or  [0C]*2"
        />
        <div className={`font-mono text-xs ${eqValidation.valid ? 'text-emerald-400' : 'text-red-400'}`}>
          {eqValidation.valid
            ? `✓ Valid — Sample result (A=12, B=80, [0C]=2400): ${eqValidation.sample?.toFixed(3)}`
            : `✗ Error: ${eqValidation.error}`}
        </div>
      </div>

      {/* 8-Column CSV Importer */}
      <div className="gauge-card space-y-2 p-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Upload className="h-4 w-4 text-cyan-400" />
            {isAr ? 'استيراد قائمة PIDs مخصصة (CSV بـ 8 أعمدة)' : 'Import Custom PIDs (8-Column CSV)'}
          </h3>
          <button onClick={handleImportCsv} className="torque-btn-primary flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            {isAr ? 'استيراد' : 'Import'}
          </button>
        </div>
        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={4}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200 outline-none focus:border-cyan-400"
        />
        {csvMsg && <div className="text-xs font-semibold text-emerald-300">{csvMsg}</div>}
      </div>
    </div>
  );
};

/* ---------------- VIRTUAL DYNO & 0-100 ---------------- */
export const DynoPerformanceScreen: React.FC<{
  settings: AppSettings;
  telemetry: TelemetrySnapshot;
  speedKmh: number;
  rpm: number;
  onArmAccel: () => void;
}> = ({ settings, telemetry, speedKmh, rpm, onArmAccel }) => {
  const isAr = settings.language === 'ar';
  // G-sensor ball position
  const gxPos = 50 + Math.max(-42, Math.min(42, telemetry.gx * 35));
  const gyPos = 50 + Math.max(-42, Math.min(42, telemetry.gy * 35));

  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Zap className="h-5 w-5 text-amber-400" />
            {isAr ? 'الداينو الافتراضي واختبارات التسارع' : 'Virtual Dyno & Performance'}
          </h2>
          <p className="text-xs text-slate-400">
            {settings.vehicle.name} · {settings.vehicle.totalWeightKg} kg · VE {settings.vehicle.volumetricEfficiencyPct}%
          </p>
        </div>
        <button onClick={onArmAccel} className="torque-btn-primary rounded-xl px-4 py-2 text-xs">
          {telemetry.isAccelArmed
            ? isAr
              ? 'جاهز للقياس...'
              : 'Armed — Accelerate!'
            : isAr
            ? 'تصفير وتسليح عداد 0-100'
            : 'Arm 0-100 / 0-60 Timer'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="gauge-card p-4 text-center">
          <div className="text-xs text-slate-400">{isAr ? 'القدرة (HP)' : 'Power (HP)'}</div>
          <div className="tabular-nums mt-1 font-mono text-3xl font-extrabold text-cyan-300">
            {telemetry.estimatedHp}
          </div>
          <div className="text-[11px] text-slate-500">{telemetry.estimatedKw} kW</div>
        </div>
        <div className="gauge-card p-4 text-center">
          <div className="text-xs text-slate-400">{isAr ? 'عزم الدوران' : 'Torque'}</div>
          <div className="tabular-nums mt-1 font-mono text-3xl font-extrabold text-amber-300">
            {telemetry.estimatedTorqueNm}
          </div>
          <div className="text-[11px] text-slate-500">Nm</div>
        </div>
        <div className="gauge-card p-4 text-center">
          <div className="text-xs text-slate-400">0–100 km/h</div>
          <div className="tabular-nums mt-1 font-mono text-3xl font-extrabold text-emerald-300">
            {telemetry.zeroToHundredKmhSec ? `${telemetry.zeroToHundredKmhSec.toFixed(2)}s` : telemetry.currentAccelRunSec ? `${telemetry.currentAccelRunSec.toFixed(1)}s` : '--'}
          </div>
          <div className="text-[11px] text-slate-500">Best run</div>
        </div>
        <div className="gauge-card p-4 text-center">
          <div className="text-xs text-slate-400">0–60 mph</div>
          <div className="tabular-nums mt-1 font-mono text-3xl font-extrabold text-fuchsia-300">
            {telemetry.zeroToSixtyMphSec ? `${telemetry.zeroToSixtyMphSec.toFixed(2)}s` : '--'}
          </div>
          <div className="text-[11px] text-slate-500">{Math.round(speedKmh)} km/h · {Math.round(rpm)} rpm</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Fuel & Emissions */}
        <div className="gauge-card space-y-3 p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Gauge className="h-4 w-4 text-cyan-400" />
            {isAr ? 'استهلاك الوقود والانبعاثات' : 'Fuel Economy & Emissions'}
          </h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-950 p-3">
              <div className="text-[10px] text-slate-400">L/100km</div>
              <div className="font-mono text-lg font-extrabold text-white">{telemetry.fuelL100km}</div>
            </div>
            <div className="rounded-xl bg-slate-950 p-3">
              <div className="text-[10px] text-slate-400">MPG</div>
              <div className="font-mono text-lg font-extrabold text-cyan-300">{telemetry.fuelMpg}</div>
            </div>
            <div className="rounded-xl bg-slate-950 p-3">
              <div className="text-[10px] text-slate-400">CO₂ (g/km)</div>
              <div className="font-mono text-lg font-extrabold text-amber-300">{telemetry.co2Gkm}</div>
            </div>
          </div>
          <div className="rounded-xl bg-slate-950 p-3 text-xs text-slate-300">
            {isAr ? 'ضغط التيربو / الفراغ: ' : 'Boost / Vacuum: '}
            <span className="font-mono font-bold text-cyan-300">{telemetry.boostPsi.toFixed(1)} psi</span>
          </div>
        </div>

        {/* Accelerometer G-Force Meter */}
        <div className="gauge-card flex flex-col items-center p-4">
          <h3 className="mb-2 text-sm font-bold text-white">
            {isAr ? 'مقياس التسارع والجاذبية (G-Sensor)' : 'G-Force Accelerometer'}
          </h3>
          <svg viewBox="0 0 100 100" className="h-40 w-40 rounded-full bg-slate-950 ring-1 ring-slate-700">
            <circle cx="50" cy="50" r="42" fill="none" stroke="#1E293B" strokeWidth="1" />
            <circle cx="50" cy="50" r="24" fill="none" stroke="#1E293B" strokeWidth="1" />
            <line x1="50" y1="5" x2="50" y2="95" stroke="#1E293B" strokeWidth="1" />
            <line x1="5" y1="50" x2="95" y2="50" stroke="#1E293B" strokeWidth="1" />
            <circle cx={gxPos} cy={gyPos} r="6" fill="#00D4FF" />
          </svg>
          <div className="mt-2 font-mono text-xs text-slate-400">
            X: {telemetry.gx.toFixed(2)}g · Y: {telemetry.gy.toFixed(2)}g · Z: {telemetry.gz.toFixed(2)}g
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- CAN MONITOR & DBC IMPORT ---------------- */
export const CanMonitorScreen: React.FC<{
  settings: AppSettings;
  frames: CANFrame[];
  dbcMessages: DBCMessage[];
  onImportDbc: (msgs: DBCMessage[]) => void;
}> = ({ settings, frames, dbcMessages, onImportDbc }) => {
  const isAr = settings.language === 'ar';
  const [dbcText, setDbcText] = useState(DEFAULT_DBC_SAMPLE);
  const [msg, setMsg] = useState('');

  const handleLoadDbc = () => {
    const parsed = parseDbcFile(dbcText);
    onImportDbc(parsed);
    setMsg(isAr ? `تم تحليل ${parsed.length} رسالة DBC بنجاح.` : `Parsed ${parsed.length} DBC message(s).`);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card p-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
          <Cpu className="h-5 w-5 text-cyan-400" />
          {isAr ? 'مراقبة شبكة CAN واستيراد ملفات DBC' : 'CAN Monitor Mode & DBC Decoder'}
        </h2>
        <p className="text-xs text-slate-400">
          {isAr
            ? `الرسائل المعرّفة في DBC: ${dbcMessages.length} — عرض هجين لإطارات CAN الخام والمفكّكة.`
            : `Loaded DBC messages: ${dbcMessages.length} — hybrid raw & decoded CAN frame view.`}
        </p>
      </div>

      <div className="gauge-card overflow-x-auto p-3 font-mono text-xs">
        <table className="w-full min-w-[540px] text-start">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="p-2 text-start">ID</th>
              <th className="p-2 text-start">DLC</th>
              <th className="p-2 text-start">Bytes (HEX)</th>
              <th className="p-2 text-start">{isAr ? 'فك التشفير (DBC)' : 'DBC Decoded'}</th>
            </tr>
          </thead>
          <tbody>
            {frames.map((f, i) => (
              <tr key={`${f.idHex}-${i}`} className="border-b border-slate-800/50">
                <td className="p-2 font-bold text-cyan-300">{f.idHex}</td>
                <td className="p-2 text-slate-400">{f.dlc}</td>
                <td className="p-2 text-emerald-300">
                  {f.bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')}
                </td>
                <td className="p-2 text-amber-200">
                  {f.decodedName ? (
                    <>
                      <span className="font-bold text-white">{f.decodedName}: </span>
                      {Object.entries(f.decodedSignals ?? {})
                        .map(([k, v]) => `${k}=${v}`)
                        .join(' · ')}
                    </>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="gauge-card space-y-2 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">{isAr ? 'محرر / مستورد DBC' : 'DBC Definition Importer'}</h3>
          <button onClick={handleLoadDbc} className="torque-btn-primary rounded-lg px-3 py-1.5 text-xs">
            {isAr ? 'تحليل وتطبيق DBC' : 'Parse & Apply DBC'}
          </button>
        </div>
        <textarea
          value={dbcText}
          onChange={(e) => setDbcText(e.target.value)}
          rows={6}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200 outline-none focus:border-cyan-400"
        />
        {msg && <div className="text-xs font-semibold text-emerald-300">{msg}</div>}
      </div>
    </div>
  );
};
