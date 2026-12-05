import React, { useState } from 'react';
import { formatSolveTime } from '../lib/rubikEngine';
import { formatVnd } from '../lib/vietnamTime';

export function SolveProgressionChart({
  series,
}: {
  series: { index: number; ao5: number | null; single: number }[];
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const valid = series.filter((s) => s.single > 0);
  if (valid.length < 2) {
    return (
      <div className="h-56 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500 shadow-xs">
        Cần ít nhất 2 lượt giải hợp lệ để hiển thị biểu đồ tiến bộ.
      </div>
    );
  }

  const recent = series.slice(-60);
  const allVals = recent.flatMap((d) => [d.single > 0 ? d.single : [], d.ao5 && d.ao5 > 0 ? d.ao5 : []]).flat();
  const minVal = Math.max(0, Math.min(...allVals) * 0.85);
  const maxVal = Math.max(...allVals) * 1.08;
  const span = Math.max(100, maxVal - minVal);

  const w = 720;
  const h = 220;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const getX = (i: number) => padL + (i / Math.max(1, recent.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - ((val - minVal) / span) * plotH;

  const singlePoints = recent
    .map((d, i) => (d.single > 0 ? `${getX(i).toFixed(1)},${getY(d.single).toFixed(1)}` : null))
    .filter(Boolean)
    .join(' ');

  const ao5Points = recent
    .map((d, i) => (d.ao5 && d.ao5 > 0 ? `${getX(i).toFixed(1)},${getY(d.ao5).toFixed(1)}` : null))
    .filter(Boolean)
    .join(' ');

  const hovered = hoverIdx !== null ? recent[hoverIdx] : null;

  return (
    <div className="relative rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-600 inline-block" /> Single
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-violet-600 inline-block" /> Ao5
          </span>
        </div>
        {hovered && (
          <div className="text-xs font-mono text-slate-700">
            Lượt #{hovered.index} · Single: <span className="text-sky-700 font-semibold">{formatSolveTime(hovered.single)}</span>
            {hovered.ao5 ? (
              <>
                {' '}
                · Ao5: <span className="text-violet-700 font-semibold">{formatSolveTime(hovered.ao5)}</span>
              </>
            ) : null}
          </div>
        )}
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-52 overflow-visible">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * t;
          const val = maxVal - span * t;
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill="#64748B" fontSize="11" className="font-mono">
                {formatSolveTime(val)}
              </text>
            </g>
          );
        })}

        {singlePoints && (
          <polyline fill="none" stroke="#0284C7" strokeWidth="2" strokeLinejoin="round" points={singlePoints} opacity="0.8" />
        )}
        {ao5Points && (
          <polyline fill="none" stroke="#7C3AED" strokeWidth="2.5" strokeLinejoin="round" points={ao5Points} />
        )}

        {recent.map((d, i) => (
          <g key={d.index} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)}>
            <rect x={getX(i) - 6} y={padT} width={12} height={plotH} fill="transparent" />
            {d.single > 0 && (
              <circle
                cx={getX(i)}
                cy={getY(d.single)}
                r={hoverIdx === i ? 4.5 : 2.5}
                fill="#0284C7"
              />
            )}
            {d.ao5 && d.ao5 > 0 && (
              <circle
                cx={getX(i)}
                cy={getY(d.ao5)}
                r={hoverIdx === i ? 5 : 3}
                fill="#7C3AED"
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function RevenueBarChart({
  bars,
}: {
  bars: { label: string; amount: number }[];
}) {
  const maxVal = Math.max(100000, ...bars.map((b) => b.amount));
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex items-end gap-2 h-44 pt-4">
        {bars.map((b) => {
          const pct = Math.max(4, Math.round((b.amount / maxVal) * 100));
          return (
            <div key={b.label} className="flex-1 flex flex-col items-center gap-2 min-w-0">
              <div className="w-full flex items-end justify-center h-32">
                <div
                  className="w-full max-w-[36px] rounded-t-md bg-gradient-to-t from-violet-600 to-violet-400 transition-all"
                  style={{ height: `${pct}%` }}
                  title={`${b.label}: ${formatVnd(b.amount)}`}
                />
              </div>
              <span className="text-[11px] font-mono text-slate-500 truncate max-w-full">{b.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
