import { useState } from 'react';
import { PASS_PERCENT } from '../lib/scoring.js';

/**
 * Single-series bar chart of best quiz score per level (0-100%).
 * One hue (no legend needed), recessive grid, a dashed pass-mark reference line,
 * hover/focus tooltips, and a table view for screen readers and exact values.
 * @param {{data: {id:string, label:string, short:string, value:number|null}[]}} props
 */
export default function AccuracyChart({ data }) {
  const [hover, setHover] = useState(null);
  const [showTable, setShowTable] = useState(false);

  const W = 640;
  const H = 260;
  const pad = { top: 16, right: 12, bottom: 36, left: 40 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const slot = innerW / data.length;
  const barW = Math.min(36, slot * 0.6);
  const y = (v) => pad.top + innerH - (v / 100) * innerH;
  const ticks = [0, 25, 50, 75, 100];
  const r = 4;

  // Bar path with 4px rounded top corners and a square base on the axis.
  const barPath = (x, top, w) => {
    const h = pad.top + innerH - top;
    if (h <= 0) return '';
    const rr = Math.min(r, h, w / 2);
    return `M${x},${pad.top + innerH} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + w - rr} Q${x + w},${top} ${x + w},${top + rr} V${pad.top + innerH} Z`;
  };

  const active = hover != null ? data[hover] : null;

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          onClick={() => setShowTable((s) => !s)}
          className="text-xs font-medium text-indigo-600 underline dark:text-indigo-400"
        >
          {showTable ? 'Show chart' : 'Show as table'}
        </button>
      </div>

      {showTable ? (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="py-2 font-semibold">Level</th>
              <th className="py-2 text-right font-semibold">Best score</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.id} className="border-b border-slate-100 dark:border-slate-800/60">
                <td className="py-1.5">{d.label}</td>
                <td className="py-1.5 text-right tabular-nums">{d.value == null ? 'Not attempted' : `${d.value}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Best quiz score per level. ${data
              .map((d) => `${d.label}: ${d.value == null ? 'not attempted' : `${d.value}%`}`)
              .join('; ')}`}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeWidth="1" />
                <text x={pad.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-slate-500 text-[11px] dark:fill-slate-400">
                  {t}%
                </text>
              </g>
            ))}
            <line
              x1={pad.left}
              x2={W - pad.right}
              y1={y(PASS_PERCENT)}
              y2={y(PASS_PERCENT)}
              className="stroke-slate-500 dark:stroke-slate-400"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <text x={W - pad.right} y={y(PASS_PERCENT) - 5} textAnchor="end" className="fill-slate-600 text-[11px] dark:fill-slate-300">
              Pass mark {PASS_PERCENT}%
            </text>

            {data.map((d, i) => {
              const x = pad.left + i * slot + (slot - barW) / 2;
              const v = d.value ?? 0;
              return (
                <g key={d.id}>
                  {/* Hit target spans the whole slot, larger than the bar. */}
                  <rect
                    x={pad.left + i * slot}
                    y={pad.top}
                    width={slot}
                    height={innerH}
                    fill={hover === i ? 'var(--chart-grid)' : 'transparent'}
                    opacity="0.5"
                    tabIndex={0}
                    aria-label={`${d.label}: ${d.value == null ? 'not attempted' : `${d.value}%`}`}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                  />
                  {d.value != null && v > 0 && (
                    <path d={barPath(x, y(v), barW)} fill="var(--chart-bar)" pointerEvents="none" />
                  )}
                  {d.value == null && (
                    <text x={x + barW / 2} y={y(0) - 6} textAnchor="middle" className="fill-slate-400 text-[11px]" pointerEvents="none">–</text>
                  )}
                  <text x={x + barW / 2} y={H - pad.bottom + 18} textAnchor="middle" className="fill-slate-600 text-[11px] dark:fill-slate-300" pointerEvents="none">
                    {d.short}
                  </text>
                </g>
              );
            })}
          </svg>
          {active && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800"
              style={{
                left: `${((pad.left + hover * slot + slot / 2) / W) * 100}%`,
                top: 0,
              }}
            >
              <div className="font-semibold">{active.label}</div>
              <div className="tabular-nums">{active.value == null ? 'Not attempted yet' : `Best score: ${active.value}%`}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
