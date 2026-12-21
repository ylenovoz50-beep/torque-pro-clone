import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Download,
  MapPin,
  Plug,
  Send,
  XCircle
} from 'lucide-react';
import { exportTripToKml } from '../core/telemetry';
import type {
  ATCommandLog,
  AppSettings,
  LiveReading,
  Mode06TestResult,
  PIDDefinition,
  TelemetrySnapshot,
  TripSummary
} from '../types/torque';

/* ---------------- MAP VIEW ---------------- */
export const MapViewScreen: React.FC<{
  settings: AppSettings;
  trips: TripSummary[];
  telemetry: TelemetrySnapshot;
  onResetTrip: () => void;
  onResetFillup: () => void;
}> = ({ settings, trips, telemetry, onResetTrip, onResetFillup }) => {
  const isAr = settings.language === 'ar';
  const [selectedTripId, setSelectedTripId] = useState(trips[0]?.id ?? '');
  const trip = trips.find((t) => t.id === selectedTripId) ?? trips[0];

  const downloadKml = () => {
    if (!trip) return;
    const kml = exportTripToKml(trip);
    const blob = new Blob([kml], { type: 'application/vnd.google-earth.kml+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `torque-trip-${trip.id}.kml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Compute polyline points for SVG map preview
  const pts = trip?.points ?? [];
  const minLat = Math.min(...pts.map((p) => p.lat), 24.69);
  const maxLat = Math.max(...pts.map((p) => p.lat), 24.76);
  const minLon = Math.min(...pts.map((p) => p.lon), 46.66);
  const maxLon = Math.max(...pts.map((p) => p.lon), 46.72);
  const mapPolyline = pts
    .map((p) => {
      const x = 30 + ((p.lon - minLon) / Math.max(0.001, maxLon - minLon)) * 440;
      const y = 210 - ((p.lat - minLat) / Math.max(0.001, maxLat - minLat)) * 180;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-4 pb-8">
      {/* UX Improvement #4: Clear separation between Trip, Since Fill-up, and Odometer */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="gauge-card flex items-center justify-between p-4">
          <div>
            <div className="text-xs text-slate-400">{isAr ? 'عداد الرحلة الحالية (Trip)' : 'Current Trip'}</div>
            <div className="tabular-nums font-mono text-2xl font-extrabold text-cyan-300">
              {settings.vehicle.tripKm.toFixed(2)} km
            </div>
          </div>
          <button onClick={onResetTrip} className="torque-btn rounded-lg px-2.5 py-1.5 text-xs text-slate-200">
            {isAr ? 'تصفير' : 'Reset'}
          </button>
        </div>
        <div className="gauge-card flex items-center justify-between p-4">
          <div>
            <div className="text-xs text-slate-400">{isAr ? 'منذ آخر تعبئة (Since Fill-up)' : 'Since Fill-up'}</div>
            <div className="tabular-nums font-mono text-2xl font-extrabold text-emerald-300">
              {settings.vehicle.sinceFillupKm.toFixed(1)} km
            </div>
          </div>
          <button onClick={onResetFillup} className="torque-btn rounded-lg px-2.5 py-1.5 text-xs text-slate-200">
            {isAr ? 'تعبئة جديدة' : 'Refill'}
          </button>
        </div>
        <div className="gauge-card flex items-center justify-between p-4">
          <div>
            <div className="text-xs text-slate-400">{isAr ? 'العداد الكلي (Odometer)' : 'Total Odometer'}</div>
            <div className="tabular-nums font-mono text-2xl font-extrabold text-white">
              {Math.round(settings.vehicle.odometerKm).toLocaleString()} km
            </div>
          </div>
          <Compass className="h-7 w-7 text-amber-400" />
        </div>
      </div>

      {/* Interactive GPS Route Preview */}
      <div className="gauge-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-400" />
            <h3 className="font-bold text-white">{trip?.name}</h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-400">
              GPS: {telemetry.lat.toFixed(4)}, {telemetry.lon.toFixed(4)} · {telemetry.bearingDeg.toFixed(0)}°
            </span>
            <button onClick={downloadKml} className="torque-btn-primary flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs">
              <Download className="h-3.5 w-3.5" />
              {isAr ? 'تصدير KML' : 'Export KML'}
            </button>
          </div>
        </div>
        <svg viewBox="0 0 500 240" className="h-56 w-full rounded-xl bg-slate-950 ring-1 ring-slate-800">
          {Array.from({ length: 10 }).map((_, i) => (
            <line key={`v${i}`} x1={i * 50} y1={0} x2={i * 50} y2={240} stroke="#162033" strokeWidth="1" />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <line key={`h${i}`} x1={0} y1={i * 40} x2={500} y2={i * 40} stroke="#162033" strokeWidth="1" />
          ))}
          <polyline points={mapPolyline} fill="none" stroke="#00D4FF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {pts.map((p, idx) => {
            const x = 30 + ((p.lon - minLon) / Math.max(0.001, maxLon - minLon)) * 440;
            const y = 210 - ((p.lat - minLat) / Math.max(0.001, maxLat - minLat)) * 180;
            return (
              <circle
                key={idx}
                cx={x}
                cy={y}
                r={idx === 0 || idx === pts.length - 1 ? 6 : 3.5}
                fill={idx === 0 ? '#10B981' : idx === pts.length - 1 ? '#EF4444' : '#38BDF8'}
              />
            );
          })}
        </svg>

        {trip && (
          <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-5">
            <div className="rounded-lg bg-slate-950 p-2">
              <div className="text-slate-400">{isAr ? 'المسافة' : 'Distance'}</div>
              <div className="font-mono font-bold text-white">{trip.distanceKm} km</div>
            </div>
            <div className="rounded-lg bg-slate-950 p-2">
              <div className="text-slate-400">{isAr ? 'متوسط السرعة' : 'Avg Speed'}</div>
              <div className="font-mono font-bold text-white">{trip.avgSpeedKmh} km/h</div>
            </div>
            <div className="rounded-lg bg-slate-950 p-2">
              <div className="text-slate-400">{isAr ? 'خمول Idle' : 'Idle %'}</div>
              <div className="font-mono font-bold text-amber-300">{trip.idlePct}%</div>
            </div>
            <div className="rounded-lg bg-slate-950 p-2">
              <div className="text-slate-400">{isAr ? 'مدينة City' : 'City %'}</div>
              <div className="font-mono font-bold text-cyan-300">{trip.cityPct}%</div>
            </div>
            <div className="rounded-lg bg-slate-950 p-2">
              <div className="text-slate-400">{isAr ? 'سريع Highway' : 'Highway %'}</div>
              <div className="font-mono font-bold text-emerald-300">{trip.highwayPct}%</div>
            </div>
          </div>
        )}
      </div>

      {/* Trip History */}
      <div className="space-y-2">
        {trips.map((t) => (
          <button
            key={t.id}
            onClick={() => setSelectedTripId(t.id)}
            className={`gauge-card flex w-full items-center justify-between p-3.5 text-start transition ${
              t.id === trip?.id ? 'border-cyan-400' : ''
            }`}
          >
            <div>
              <div className="font-bold text-white">{t.name}</div>
              <div className="text-xs text-slate-400">
                {t.distanceKm} km · {t.avgFuelL100} L/100km · CO₂ {t.co2Kg} kg
              </div>
            </div>
            <span className="font-mono text-xs text-cyan-400">{t.maxSpeedKmh} km/h max</span>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- TEST RESULTS (MODE 06) ---------------- */
export const TestResultsScreen: React.FC<{
  settings: AppSettings;
  results: Mode06TestResult[];
}> = ({ settings, results }) => {
  const isAr = settings.language === 'ar';
  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card p-4">
        <h2 className="text-xl font-extrabold text-white">
          {isAr ? 'نتائج فحص المكونات والحساسات (Mode 06 / Mode 05)' : 'Component Test Results (Mode 06)'}
        </h2>
        <p className="text-xs text-slate-400">
          {isAr ? 'نتائج مراقبة حساسات الأكسجين والمحول الحفاز والتقطيع ونظام EVAP.' : 'On-board monitoring test results including O2 sensors, catalyst, misfire & EVAP.'}
        </p>
      </div>
      <div className="space-y-2.5">
        {results.map((r) => (
          <div key={`${r.tid}-${r.cid}`} className="gauge-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                  TID {r.tid} / CID {r.cid}
                </span>
                <span className="text-sm font-bold text-white">{isAr ? r.nameAr : r.nameEn}</span>
              </div>
              <div className="mt-1 font-mono text-xs text-slate-400">
                Min: {r.min} · Value: <span className="font-bold text-white">{r.value} {r.units}</span> · Max: {r.max}
              </div>
            </div>
            <div
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                r.passed
                  ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'bg-red-500/15 text-red-300 ring-1 ring-red-500/40'
              }`}
            >
              {r.passed ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              {r.passed ? (isAr ? 'ناجح' : 'PASS') : isAr ? 'فشل' : 'FAIL'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- MULTI-SENSOR GRAPHING ---------------- */
export const GraphingScreen: React.FC<{
  settings: AppSettings;
  pids: PIDDefinition[];
  readings: Record<string, LiveReading>;
}> = ({ settings, pids, readings }) => {
  const isAr = settings.language === 'ar';
  const [selected, setSelected] = useState<string[]>(['010C', '010D', '0114']);
  const palette = ['#00D4FF', '#10B981', '#F59E0B', '#F43F5E', '#A855F7'];

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 5 ? [...prev, id] : prev
    );
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card p-4">
        <h2 className="text-xl font-extrabold text-white">
          {isAr ? 'الرسوم البيانية المتعددة (Graphing)' : 'Multi-Sensor Live Graphing'}
        </h2>
        <p className="text-xs text-slate-400">
          {isAr ? 'اختر حتى 5 حساسات لمقارنة تغيراتها لحظياً على نفس المخطط.' : 'Select up to 5 sensors to compare in real time.'}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {pids.slice(0, 12).map((p) => {
            const idx = selected.indexOf(p.id);
            const active = idx >= 0;
            return (
              <button
                key={p.id}
                onClick={() => toggle(p.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  active ? 'bg-slate-800 text-white' : 'border-slate-700 bg-slate-950 text-slate-400'
                }`}
                style={active ? { borderColor: palette[idx % palette.length], color: palette[idx % palette.length] } : undefined}
              >
                {isAr ? p.nameAr : p.shortName}
              </button>
            );
          })}
        </div>
      </div>

      <div className="gauge-card p-4">
        <svg viewBox="0 0 600 240" className="h-64 w-full rounded-xl bg-slate-950 ring-1 ring-slate-800">
          {[0.2, 0.4, 0.6, 0.8].map((g) => (
            <line key={g} x1={0} y1={g * 240} x2={600} y2={g * 240} stroke="#1E293B" strokeDasharray="4 4" />
          ))}
          {selected.map((id, sIdx) => {
            const pid = pids.find((p) => p.id === id);
            const hist = readings[id]?.history ?? [];
            if (!pid || hist.length < 2) return null;
            const span = Math.max(0.001, pid.max - pid.min);
            const poly = hist
              .slice(-60)
              .map((h, i, arr) => {
                const x = (i / (arr.length - 1)) * 600;
                const y = 230 - Math.max(0, Math.min(1, (h.v - pid.min) / span)) * 215;
                return `${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polyline
                key={id}
                points={poly}
                fill="none"
                stroke={palette[sIdx % palette.length]}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
        </svg>
        <div className="mt-3 flex flex-wrap gap-3 text-xs">
          {selected.map((id, sIdx) => {
            const pid = pids.find((p) => p.id === id);
            if (!pid) return null;
            const val = readings[id]?.value ?? 0;
            return (
              <div key={id} className="flex items-center gap-2 font-mono">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: palette[sIdx % palette.length] }} />
                <span className="text-slate-300">{isAr ? pid.nameAr : pid.shortName}:</span>
                <span className="font-bold text-white">
                  {val.toFixed(pid.decimals ?? 1)} {pid.units}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- ADAPTER STATUS & ELM327 CONSOLE ---------------- */
export const AdapterStatusScreen: React.FC<{
  settings: AppSettings;
  connected: boolean;
  protocolName: string;
  readSpeed: number;
  errorCount: number;
  logs: ATCommandLog[];
  onReconnect: () => void;
  onSendRaw: (cmd: string) => void;
}> = ({ settings, connected, protocolName, readSpeed, errorCount, logs, onReconnect, onSendRaw }) => {
  const isAr = settings.language === 'ar';
  const [rawCmd, setRawCmd] = useState('ATRV');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawCmd.trim()) return;
    onSendRaw(rawCmd.trim());
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="gauge-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Plug className="h-5 w-5 text-cyan-400" />
            {isAr ? 'حالة المحوّل (ELM327 Adapter Status)' : 'ELM327 Adapter Status'}
          </h2>
          <p className="text-xs text-slate-400">{protocolName}</p>
        </div>
        <button onClick={onReconnect} className="torque-btn-primary rounded-xl px-4 py-2 text-xs">
          {isAr ? 'إعادة تهيئة ATZ' : 'Re-run AT Init'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="gauge-card p-3">
          <div className="text-[11px] text-slate-400">{isAr ? 'الاتصال' : 'Connection'}</div>
          <div className={`font-bold ${connected ? 'text-emerald-400' : 'text-red-400'}`}>
            {connected ? (isAr ? 'متصل' : 'Connected') : isAr ? 'مفصول' : 'Disconnected'}
          </div>
        </div>
        <div className="gauge-card p-3">
          <div className="text-[11px] text-slate-400">{isAr ? 'نوع الربط' : 'Transport'}</div>
          <div className="font-mono font-bold uppercase text-cyan-300">{settings.adapter.connectionType}</div>
        </div>
        <div className="gauge-card p-3">
          <div className="text-[11px] text-slate-400">{isAr ? 'سرعة القراءة' : 'PID Read Speed'}</div>
          <div className="tabular-nums font-mono font-bold text-white">{readSpeed.toFixed(1)} PIDs/s</div>
        </div>
        <div className="gauge-card p-3">
          <div className="text-[11px] text-slate-400">{isAr ? 'أخطاء البيانات' : 'Data Errors'}</div>
          <div className="tabular-nums font-mono font-bold text-emerald-300">{errorCount}</div>
        </div>
      </div>

      {/* Raw Command Console */}
      <form onSubmit={handleSend} className="gauge-card flex gap-2 p-3">
        <input
          value={rawCmd}
          onChange={(e) => setRawCmd(e.target.value)}
          placeholder="ATZ, ATRV, 010C, 0100, ATDP..."
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm uppercase text-cyan-300 outline-none focus:border-cyan-400"
        />
        <button type="submit" className="torque-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
          <Send className="h-3.5 w-3.5" />
          {isAr ? 'إرسال' : 'Send'}
        </button>
      </form>

      {/* AT Command Log */}
      <div className="gauge-card max-h-80 overflow-y-auto p-3 font-mono text-xs">
        {logs.map((l) => (
          <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 py-1.5">
            <div>
              <span className="font-bold text-cyan-400">&gt; {l.command}</span>
              <span className="mx-2 text-slate-500">→</span>
              <span className="text-emerald-300">{l.response}</span>
              {l.note && <span className="ms-2 text-[10px] text-slate-500">({l.note})</span>}
            </div>
            <span className="text-[10px] text-slate-500">{l.latencyMs}ms</span>
          </div>
        ))}
      </div>
    </div>
  );
};
