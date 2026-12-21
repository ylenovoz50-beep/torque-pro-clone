import React from 'react';
import type { GaugeType } from '../types/torque';

interface GaugeProps {
  type: GaugeType;
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  decimals?: number;
  warningThreshold?: number;
  showWarning?: boolean;
  minRecorded?: number;
  maxRecorded?: number;
  history?: { t: number; v: number }[];
  accentColor?: string;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export const AutomotiveGauge: React.FC<GaugeProps> = ({
  type,
  label,
  value,
  min,
  max,
  unit,
  decimals = 0,
  warningThreshold,
  showWarning = true,
  minRecorded,
  maxRecorded,
  history = [],
  accentColor = '#00D4FF'
}) => {
  const span = Math.max(0.0001, max - min);
  const ratio = clamp((value - min) / span, 0, 1);
  const isWarning = showWarning && warningThreshold !== undefined && value >= warningThreshold;
  const activeColor = isWarning ? '#EF4444' : accentColor;
  const formatted = Number.isFinite(value) ? value.toFixed(decimals) : '0';

  if (type === 'digital') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-between px-2 py-1 text-center">
        <span className="truncate text-xs font-semibold text-slate-400">{label}</span>
        <div
          className="tabular-nums my-1 text-3xl font-extrabold tracking-tight sm:text-4xl"
          style={{ color: activeColor, textShadow: `0 0 18px ${activeColor}40` }}
        >
          {formatted}
        </div>
        <div className="flex w-full items-center justify-between text-[11px] text-slate-400">
          <span className="font-mono">
            {minRecorded !== undefined ? `▼${minRecorded.toFixed(decimals)}` : ''}
          </span>
          <span className="font-bold text-slate-300">{unit}</span>
          <span className="font-mono">
            {maxRecorded !== undefined ? `▲${maxRecorded.toFixed(decimals)}` : ''}
          </span>
        </div>
      </div>
    );
  }

  if (type === 'bar') {
    const pct = ratio * 100;
    const warnPct = warningThreshold !== undefined ? clamp(((warningThreshold - min) / span) * 100, 0, 100) : null;
    return (
      <div className="flex h-full w-full flex-col justify-center gap-2 px-3 py-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-semibold text-slate-300">{label}</span>
          <div className="flex items-baseline gap-1.5">
            <span className="tabular-nums text-xl font-extrabold" style={{ color: activeColor }}>
              {formatted}
            </span>
            <span className="text-xs font-semibold text-slate-400">{unit}</span>
          </div>
        </div>
        <div className="relative h-5 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-slate-700/70">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              width: `${pct}%`,
              background: isWarning
                ? 'linear-gradient(90deg, #f59e0b 0%, #ef4444 100%)'
                : `linear-gradient(90deg, #3b82f6 0%, ${activeColor} 100%)`,
              boxShadow: `0 0 14px ${activeColor}66`
            }}
          />
          {warnPct !== null && showWarning && (
            <div
              className="absolute bottom-0 top-0 w-0.5 bg-red-400/90"
              style={{ left: `${warnPct}%` }}
            />
          )}
        </div>
        <div className="flex justify-between font-mono text-[10px] text-slate-500">
          <span>{min}</span>
          {minRecorded !== undefined && maxRecorded !== undefined && (
            <span className="text-slate-400">
              min {minRecorded.toFixed(decimals)} · max {maxRecorded.toFixed(decimals)}
            </span>
          )}
          <span>{max}</span>
        </div>
      </div>
    );
  }

  if (type === 'graph') {
    const w = 360;
    const h = 110;
    const pts = history.slice(-60);
    const poly =
      pts.length > 1
        ? pts
            .map((p, i) => {
              const x = (i / (pts.length - 1)) * w;
              const y = h - 8 - clamp((p.v - min) / span, 0, 1) * (h - 18);
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ')
        : `0,${h - 10} ${w},${h - 10}`;
    const areaPoly = `0,${h} ${poly} ${w},${h}`;

    return (
      <div className="flex h-full w-full flex-col justify-between gap-1 px-2 py-1">
        <div className="flex items-center justify-between text-xs">
          <span className="truncate font-semibold text-slate-300">{label}</span>
          <span className="tabular-nums font-mono font-bold" style={{ color: activeColor }}>
            {formatted} <span className="text-slate-400">{unit}</span>
          </span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="h-24 w-full overflow-visible" preserveAspectRatio="none">
          <defs>
            <linearGradient id={`grad-${label.replace(/\W/g, '')}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={activeColor} stopOpacity="0.38" />
              <stop offset="100%" stopColor={activeColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => (
            <line
              key={g}
              x1={0}
              x2={w}
              y1={h * g}
              y2={h * g}
              stroke="#243146"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          ))}
          <polygon points={areaPoly} fill={`url(#grad-${label.replace(/\W/g, '')})`} />
          <polyline
            points={poly}
            fill="none"
            stroke={activeColor}
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
        <div className="flex justify-between font-mono text-[10px] text-slate-500">
          <span>{min}</span>
          <span>Live 60 samples</span>
          <span>{max}</span>
        </div>
      </div>
    );
  }

  if (type === 'half_dial') {
    const startA = -90;
    const endA = 90;
    const valA = startA + ratio * 180;
    const needleTip = polarToCartesian(100, 96, 62, valA);
    return (
      <div className="flex h-full w-full flex-col items-center justify-between px-1">
        <span className="truncate text-xs font-semibold text-slate-300">{label}</span>
        <svg viewBox="0 0 200 120" className="w-full max-w-[220px]">
          <path d={describeArc(100, 96, 74, startA, endA)} fill="none" stroke="#1E293B" strokeWidth="14" strokeLinecap="round" />
          <path d={describeArc(100, 96, 74, startA, valA)} fill="none" stroke={activeColor} strokeWidth="14" strokeLinecap="round" />
          <line x1={100} y1={96} x2={needleTip.x} y2={needleTip.y} stroke={isWarning ? '#EF4444' : '#F8FAFC'} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx={100} cy={96} r={7} fill={activeColor} />
          <text x={100} y={80} textAnchor="middle" fill={activeColor} fontSize="26" fontWeight="800" className="tabular-nums">
            {formatted}
          </text>
          <text x={100} y={114} textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
            {unit}
          </text>
        </svg>
      </div>
    );
  }

  // dial_needle & dial_meter (full 270° circular automotive gauges)
  const startA = -135;
  const endA = 135;
  const valA = startA + ratio * 270;
  const warnAngle =
    warningThreshold !== undefined
      ? startA + clamp((warningThreshold - min) / span, 0, 1) * 270
      : null;
  const needleTip = polarToCartesian(100, 100, 68, valA);

  const ticks = [];
  const tickCount = 8;
  for (let i = 0; i <= tickCount; i++) {
    const a = startA + (i / tickCount) * 270;
    const outer = polarToCartesian(100, 100, 82, a);
    const inner = polarToCartesian(100, 100, 72, a);
    ticks.push(
      <line
        key={i}
        x1={inner.x}
        y1={inner.y}
        x2={outer.x}
        y2={outer.y}
        stroke={warnAngle !== null && a >= warnAngle && showWarning ? '#EF4444' : '#64748B'}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-between">
      <span className="truncate text-xs font-semibold text-slate-300">{label}</span>
      <svg viewBox="0 0 200 185" className="w-full max-w-[210px]">
        <circle cx={100} cy={100} r={88} fill="#0A0F18" stroke="#1E293B" strokeWidth="2" />
        <path
          d={describeArc(100, 100, 77, startA, endA)}
          fill="none"
          stroke="#1E293B"
          strokeWidth={type === 'dial_meter' ? '14' : '8'}
          strokeLinecap="round"
        />
        {warnAngle !== null && showWarning && (
          <path
            d={describeArc(100, 100, 77, warnAngle, endA)}
            fill="none"
            stroke="#EF4444"
            strokeWidth={type === 'dial_meter' ? '14' : '6'}
            strokeOpacity="0.65"
            strokeLinecap="round"
          />
        )}
        <path
          d={describeArc(100, 100, 77, startA, valA)}
          fill="none"
          stroke={activeColor}
          strokeWidth={type === 'dial_meter' ? '14' : '8'}
          strokeLinecap="round"
        />
        {ticks}
        {type === 'dial_needle' && (
          <>
            <line
              x1={100}
              y1={100}
              x2={needleTip.x}
              y2={needleTip.y}
              stroke={isWarning ? '#EF4444' : '#F8FAFC'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx={100} cy={100} r={8} fill={activeColor} stroke="#080B10" strokeWidth="2" />
          </>
        )}
        <text
          x={100}
          y={type === 'dial_meter' ? 108 : 148}
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize={type === 'dial_meter' ? '30' : '26'}
          fontWeight="800"
          className="tabular-nums"
        >
          {formatted}
        </text>
        <text
          x={100}
          y={type === 'dial_meter' ? 130 : 168}
          textAnchor="middle"
          fill={activeColor}
          fontSize="12"
          fontWeight="700"
        >
          {unit}
        </text>
      </svg>
    </div>
  );
};
