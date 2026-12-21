import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CircleDot,
  Download,
  FlipVertical,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  X
} from 'lucide-react';
import { AutomotiveGauge } from '../components/Gauges';
import { convertMeasurement } from '../core/units';
import type {
  AppSettings,
  DashboardPage,
  GaugeSize,
  GaugeType,
  GaugeWidget,
  LiveReading,
  PIDDefinition
} from '../types/torque';

interface Props {
  settings: AppSettings;
  pages: DashboardPage[];
  activePageId: string;
  pids: PIDDefinition[];
  readings: Record<string, LiveReading>;
  isLogging: boolean;
  loggedCount: number;
  onSelectPage: (id: string) => void;
  onToggleHud: () => void;
  onToggleLogging: () => void;
  onExportCsv: () => void;
  onResetMinMax: () => void;
  onAddWidget: (widget: Omit<GaugeWidget, 'id' | 'order'>) => void;
  onRemoveWidget: (widgetId: string) => void;
  onMoveWidget: (widgetId: string, dir: -1 | 1) => void;
  onUpdateWidget: (widgetId: string, patch: Partial<GaugeWidget>) => void;
}

const GAUGE_TYPES: { id: GaugeType; ar: string; en: string }[] = [
  { id: 'dial_needle', ar: 'عداد دائري بإبرة', en: 'Dial (Needle)' },
  { id: 'dial_meter', ar: 'عداد دائري مقوّس', en: 'Dial (Meter)' },
  { id: 'half_dial', ar: 'نصف دائرة بإبرة', en: 'Half Dial' },
  { id: 'digital', ar: 'قراءة رقمية', en: 'Digital Display' },
  { id: 'bar', ar: 'شريط قياس', en: 'Bar Display' },
  { id: 'graph', ar: 'رسم بياني لحظي', en: 'Live Graph' }
];

const GAUGE_SIZES: { id: GaugeSize; ar: string; en: string }[] = [
  { id: 'sm', ar: 'صغير', en: 'Small' },
  { id: 'md', ar: 'متوسط', en: 'Medium' },
  { id: 'lg', ar: 'كبير', en: 'Large' },
  { id: 'wide', ar: 'عريض', en: 'Wide' }
];

export const RealtimeScreen: React.FC<Props> = ({
  settings,
  pages,
  activePageId,
  pids,
  readings,
  isLogging,
  loggedCount,
  onSelectPage,
  onToggleHud,
  onToggleLogging,
  onExportCsv,
  onResetMinMax,
  onAddWidget,
  onRemoveWidget,
  onMoveWidget,
  onUpdateWidget
}) => {
  const isAr = settings.language === 'ar';
  const [editMode, setEditMode] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPidId, setNewPidId] = useState(pids[0]?.id ?? '010C');
  const [newType, setNewType] = useState<GaugeType>('dial_needle');
  const [newSize, setNewSize] = useState<GaugeSize>('md');
  const [pidQuery, setPidQuery] = useState('');

  const page = pages.find((p) => p.id === activePageId) ?? pages[0];
  const sortedWidgets = [...(page?.widgets ?? [])].sort((a, b) => a.order - b.order);

  const filteredPids = pids.filter((p) => {
    const q = pidQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.nameAr.includes(q) ||
      p.shortName.toLowerCase().includes(q) ||
      p.modeAndPid.toLowerCase().includes(q)
    );
  });

  const handleAdd = () => {
    onAddWidget({ pidId: newPidId, type: newType, size: newSize, showWarning: true });
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {pages.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelectPage(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                p.id === activePageId
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setShowAddModal(true)}
            className="torque-btn-primary flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            {isAr ? 'إضافة عداد' : 'Add Display'}
          </button>
          <button
            onClick={() => setEditMode((e) => !e)}
            className={`torque-btn rounded-lg px-3 py-1.5 text-xs font-semibold ${
              editMode ? 'border-amber-400 text-amber-300' : 'text-slate-200'
            }`}
          >
            {editMode ? (isAr ? 'إنهاء التعديل' : 'Done Editing') : isAr ? 'تخصيص اللوحة' : 'Layout Settings'}
          </button>
          <button
            onClick={onResetMinMax}
            className="torque-btn flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            title={isAr ? 'تصفير القيم القصوى/الدنيا' : 'Reset Recorded Min/Max'}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isAr ? 'تصفير' : 'Reset'}</span>
          </button>
          <button
            onClick={onToggleHud}
            className={`torque-btn flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
              settings.hudMirrored ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'text-slate-200'
            }`}
          >
            <FlipVertical className="h-3.5 w-3.5" />
            HUD
          </button>
          <button
            onClick={onToggleLogging}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
              isLogging
                ? 'border-red-500 bg-red-500/20 text-red-300'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400'
            }`}
          >
            {isLogging ? <Square className="h-3 w-3 fill-current" /> : <CircleDot className="h-3.5 w-3.5 text-red-400" />}
            {isLogging ? `${loggedCount}` : isAr ? 'تسجيل' : 'Log'}
          </button>
          {loggedCount > 0 && (
            <button
              onClick={onExportCsv}
              className="torque-btn flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          )}
        </div>
      </div>

      {/* Responsive Gauge Grid (Mirrorable for HUD Night Mode) */}
      <div className={settings.hudMirrored ? 'hud-mirrored' : ''}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
          {sortedWidgets.map((w, idx) => {
            const pid = pids.find((p) => p.id === w.pidId) ?? pids[0];
            const reading = readings[pid.id];
            const rawVal = reading?.value ?? 0;
            const conv = convertMeasurement(rawVal, pid.units, settings);
            const convMin = convertMeasurement(pid.min, pid.units, settings).value;
            const convMax = convertMeasurement(pid.max, pid.units, settings).value;
            const convWarn =
              pid.warningThreshold !== undefined
                ? convertMeasurement(pid.warningThreshold, pid.units, settings).value
                : undefined;
            const convMinRec = reading
              ? convertMeasurement(reading.minRecorded, pid.units, settings).value
              : undefined;
            const convMaxRec = reading
              ? convertMeasurement(reading.maxRecorded, pid.units, settings).value
              : undefined;
            const convHist =
              reading?.history.map((h) => ({
                t: h.t,
                v: convertMeasurement(h.v, pid.units, settings).value
              })) ?? [];

            const spanClass =
              w.size === 'wide'
                ? 'col-span-2 md:col-span-2 xl:col-span-3'
                : w.size === 'lg'
                ? 'col-span-2 md:col-span-2 xl:col-span-2'
                : w.size === 'md'
                ? 'col-span-1 md:col-span-2 xl:col-span-2'
                : 'col-span-1 md:col-span-1 xl:col-span-1';

            return (
              <div
                key={w.id}
                className={`gauge-card relative flex min-h-[160px] flex-col justify-between p-3 ${spanClass}`}
              >
                {editMode && (
                  <div className="absolute inset-x-2 top-2 z-10 flex items-center justify-between gap-1 rounded-lg bg-slate-950/90 px-2 py-1 ring-1 ring-cyan-500/40">
                    <div className="flex items-center gap-1">
                      <button
                        disabled={idx === 0}
                        onClick={() => onMoveWidget(w.id, -1)}
                        className="rounded p-1 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                      >
                        {isAr ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        disabled={idx === sortedWidgets.length - 1}
                        onClick={() => onMoveWidget(w.id, 1)}
                        className="rounded p-1 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                      >
                        {isAr ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                      </button>
                      <select
                        value={w.size}
                        onChange={(e) => onUpdateWidget(w.id, { size: e.target.value as GaugeSize })}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-white"
                      >
                        {GAUGE_SIZES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {isAr ? s.ar : s.en}
                          </option>
                        ))}
                      </select>
                      <select
                        value={w.type}
                        onChange={(e) => onUpdateWidget(w.id, { type: e.target.value as GaugeType })}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-white"
                      >
                        {GAUGE_TYPES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {isAr ? t.ar : t.en}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={() => onRemoveWidget(w.id)}
                      className="rounded p-1 text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <AutomotiveGauge
                  type={w.type}
                  label={w.labelOverride || (isAr ? pid.nameAr : pid.shortName)}
                  value={conv.value}
                  min={convMin}
                  max={convMax}
                  unit={conv.unit}
                  decimals={pid.decimals ?? 0}
                  warningThreshold={convWarn}
                  showWarning={w.showWarning}
                  minRecorded={convMinRec}
                  maxRecorded={convMaxRec}
                  history={convHist}
                  accentColor={
                    settings.theme === 'hud_green'
                      ? '#10B981'
                      : settings.theme === 'amber_night'
                      ? '#F59E0B'
                      : settings.theme === 'carbon'
                      ? '#F43F5E'
                      : '#00D4FF'
                  }
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Display Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="gauge-card w-full max-w-lg p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">
                {isAr ? 'إضافة عداد جديد للوحة' : 'Add Display to Dashboard'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  {isAr ? 'نوع المؤشر' : 'Gauge Type'}
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {GAUGE_TYPES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setNewType(t.id)}
                      className={`rounded-lg border px-2 py-2 text-xs font-semibold ${
                        newType === t.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {isAr ? t.ar : t.en}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  {isAr ? 'الحساس (مع بحث فوري)' : 'Sensor (Instant Search)'}
                </label>
                <input
                  value={pidQuery}
                  onChange={(e) => setPidQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث باسم الحساس أو كود PID...' : 'Search by name or PID...'}
                  className="mb-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                />
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 p-1.5">
                  {filteredPids.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setNewPidId(p.id)}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs ${
                        newPidId === p.id ? 'bg-cyan-500/25 text-cyan-200' : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate font-semibold">{isAr ? p.nameAr : p.name}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {p.modeAndPid} · {p.units}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  {isAr ? 'حجم المؤشر' : 'Size'}
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {GAUGE_SIZES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setNewSize(s.id)}
                      className={`rounded-lg border py-1.5 text-xs font-semibold ${
                        newSize === s.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {isAr ? s.ar : s.en}
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={handleAdd} className="torque-btn-primary w-full rounded-xl py-2.5 text-sm">
                {isAr ? 'إضافة إلى اللوحة' : 'Add to Dashboard'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
