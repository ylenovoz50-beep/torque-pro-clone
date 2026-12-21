import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Snowflake,
  Trash2,
  XCircle
} from 'lucide-react';
import { searchDtcDatabase } from '../core/dtcDatabase';
import type { AppSettings, DTCEntry, IMReadinessMonitor } from '../types/torque';

interface Props {
  settings: AppSettings;
  dtcs: DTCEntry[];
  imMonitors: IMReadinessMonitor[];
  milOn: boolean;
  onScan: () => void;
  onClearFaults: () => void;
}

export const FaultCodesScreen: React.FC<Props> = ({
  settings,
  dtcs,
  imMonitors,
  milOn,
  onScan,
  onClearFaults
}) => {
  const isAr = settings.language === 'ar';
  const [scanning, setScanning] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFreeze, setSelectedFreeze] = useState<DTCEntry | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const stored = dtcs.filter((d) => d.status === 'stored');
  const pending = dtcs.filter((d) => d.status === 'pending');

  const searchResults = useMemo(
    () => (searchQuery.trim() ? searchDtcDatabase(searchQuery).slice(0, 8) : []),
    [searchQuery]
  );

  const handleScan = () => {
    setScanning(true);
    setTimeout(() => {
      onScan();
      setScanning(false);
    }, 450);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header Actions (matches Figure 1 from PDF p.5) */}
      <div className="gauge-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">
            {isAr ? 'أكواد الأعطال (Fault Codes)' : 'Fault Codes'}
          </h2>
          <p className="text-xs text-slate-400">
            {isAr
              ? 'فحص Mode 03 (مخزنة) · Mode 07 (معلقة) · Mode 02 (Freeze Frame) · Mode 04 (مسح)'
              : 'Mode 03 (Stored) · Mode 07 (Pending) · Mode 02 (Freeze Frame) · Mode 04 (Clear)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
              milOn
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${milOn ? 'bg-amber-400' : 'bg-emerald-400'}`} />
            MIL / CEL: {milOn ? (isAr ? 'مضيئة' : 'ON') : isAr ? 'منطفئة' : 'OFF'}
          </div>

          <button
            onClick={handleScan}
            disabled={scanning}
            className="torque-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
            {isAr ? 'فحص الآن (Scan)' : 'Scan'}
          </button>

          <button
            onClick={() => setConfirmClear(true)}
            disabled={dtcs.length === 0 && !milOn}
            className="flex items-center gap-1.5 rounded-xl border border-red-500/50 bg-red-500/15 px-4 py-2 text-xs font-bold text-red-300 hover:bg-red-500/25 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            {isAr ? 'مسح الأعطال (Mode 04)' : 'Clear Faults'}
          </button>
        </div>
      </div>

      {/* Confirm Clear Modal */}
      {confirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="gauge-card w-full max-w-md space-y-4 p-5">
            <h3 className="flex items-center gap-2 text-lg font-bold text-red-400">
              <AlertOctagon className="h-5 w-5" />
              {isAr ? 'تأكيد مسح أكواد الأعطال (Mode 04)' : 'Confirm Clear Fault Codes'}
            </h3>
            <p className="text-xs leading-relaxed text-slate-300">
              {isAr
                ? 'سيتم إرسال الأمر 04 لمسح الأكواد المخزنة والمعلقة وإطفاء لمبة فحص المحرك (MIL/CEL) ومسح بيانات Freeze Frame وإعادة تهيئة جاهزية I/M.'
                : 'This sends OBD-II Mode 04 to clear stored/pending DTCs, turn off the MIL/CEL lamp, clear Freeze Frame data, and reset I/M Readiness monitors.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmClear(false)}
                className="torque-btn rounded-xl px-4 py-2 text-xs text-slate-200"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                onClick={() => {
                  onClearFaults();
                  setConfirmClear(false);
                }}
                className="rounded-xl bg-red-500 px-4 py-2 text-xs font-bold text-white hover:bg-red-400"
              >
                {isAr ? 'تأكيد المسح' : 'Clear from ECU'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stored DTCs (Mode 03) */}
      <div className="space-y-2.5">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-red-400">
          <AlertOctagon className="h-4 w-4" />
          {isAr ? `أعطال مخزنة — STORED (Mode 03) [${stored.length}]` : `STORED (Mode 03) [${stored.length}]`}
        </h3>
        {stored.length === 0 ? (
          <div className="gauge-card flex items-center gap-3 p-4 text-sm text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
            {isAr ? 'لا توجد أعطال مخزنة في وحدة المحرك.' : 'No stored fault codes found in ECU.'}
          </div>
        ) : (
          stored.map((d) => (
            <div key={d.code} className="gauge-card border-red-500/40 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-lg font-extrabold text-red-400">{d.code}</span>
                    <span className="rounded bg-red-500/20 px-2 py-0.5 text-[10px] font-bold text-red-300">
                      {d.system}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {isAr ? d.descriptionAr : d.descriptionEn}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {isAr ? 'أسباب محتملة: ' : 'Possible causes: '}
                    {(isAr ? d.causesAr : d.causesEn).join(' · ')}
                  </p>
                </div>
                {d.freezeFrame && (
                  <button
                    onClick={() => setSelectedFreeze(d)}
                    className="torque-btn flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs text-cyan-300"
                  >
                    <Snowflake className="h-3.5 w-3.5" />
                    {isAr ? 'لقطة Freeze Frame' : 'Freeze Frame'}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pending DTCs (Mode 07) */}
      <div className="space-y-2.5">
        <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
          <Clock className="h-4 w-4" />
          {isAr ? `أعطال معلّقة — PENDING (Mode 07) [${pending.length}]` : `PENDING (Mode 07) [${pending.length}]`}
        </h3>
        {pending.length === 0 ? (
          <div className="gauge-card p-3 text-xs text-slate-400">
            {isAr ? 'لا توجد أعطال معلّقة في دورة القيادة الحالية.' : 'No pending fault codes.'}
          </div>
        ) : (
          pending.map((d) => (
            <div key={d.code} className="gauge-card border-amber-500/40 p-4">
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-extrabold text-amber-400">{d.code}</span>
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  {d.system}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-white">
                {isAr ? d.descriptionAr : d.descriptionEn}
              </p>
            </div>
          ))
        )}
      </div>

      {/* I/M Readiness Grid */}
      <div className="gauge-card p-4">
        <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-cyan-400">
          {isAr ? 'جاهزية الفحص البيئي — I/M READINESS' : 'I/M READINESS'}
        </h3>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {imMonitors.map((m) => (
            <div
              key={m.id}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold ${
                m.status === 'ready'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : m.status === 'not_ready'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-slate-700 bg-slate-900/60 text-slate-500'
              }`}
            >
              <span>{isAr ? m.nameAr : m.nameEn}</span>
              {m.status === 'ready' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : m.status === 'not_ready' ? (
                <XCircle className="h-4 w-4" />
              ) : (
                <span className="text-[10px]">N/A</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* DTC Lookup Database */}
      <div className="gauge-card p-4">
        <h3 className="mb-2 text-xs font-bold text-slate-300">
          {isAr ? 'البحث في قاعدة بيانات الأكواد (DTC Database)' : 'Search DTC Database'}
        </h3>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? 'مثال: P0301 أو Misfire أو تقطيع...' : 'e.g. P0301, catalyst, lean...'}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pe-3 ps-9 text-sm text-white outline-none focus:border-cyan-400"
          />
        </div>
        {searchResults.length > 0 && (
          <div className="mt-3 space-y-2">
            {searchResults.map((r) => (
              <div key={r.code} className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-xs">
                <span className="font-mono font-bold text-cyan-400">{r.code}</span> —{' '}
                <span className="text-slate-200">{isAr ? r.descriptionAr : r.descriptionEn}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Freeze Frame Modal */}
      {selectedFreeze?.freezeFrame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="gauge-card w-full max-w-md p-5">
            <h3 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-cyan-300">
              <Snowflake className="h-5 w-5" />
              Freeze Frame (Mode 02) — {selectedFreeze.code}
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-slate-950 p-3">
                <div className="text-slate-400">RPM</div>
                <div className="font-mono text-base font-bold text-white">{selectedFreeze.freezeFrame.rpm} rpm</div>
              </div>
              <div className="rounded-lg bg-slate-950 p-3">
                <div className="text-slate-400">{isAr ? 'السرعة' : 'Speed'}</div>
                <div className="font-mono text-base font-bold text-white">{selectedFreeze.freezeFrame.speedKmh} km/h</div>
              </div>
              <div className="rounded-lg bg-slate-950 p-3">
                <div className="text-slate-400">{isAr ? 'حرارة التبريد' : 'Coolant'}</div>
                <div className="font-mono text-base font-bold text-white">{selectedFreeze.freezeFrame.coolantC} °C</div>
              </div>
              <div className="rounded-lg bg-slate-950 p-3">
                <div className="text-slate-400">{isAr ? 'حمل المحرك' : 'Engine Load'}</div>
                <div className="font-mono text-base font-bold text-white">{selectedFreeze.freezeFrame.engineLoadPct}%</div>
              </div>
            </div>
            <button
              onClick={() => setSelectedFreeze(null)}
              className="torque-btn-primary mt-4 w-full rounded-xl py-2 text-xs"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
