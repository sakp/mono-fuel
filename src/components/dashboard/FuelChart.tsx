"use client";

import { useEffect, useRef, useState } from "react";
import { columnPath, niceScale } from "@/lib/chart";
import {
  costPerUnit,
  formatCostPerDistance,
  formatDate,
  formatDistance,
  formatMoney,
  formatNumber,
  kmToUnit,
  type DistanceUnit,
} from "@/lib/units";

import type { BillRow } from "@/lib/stats";

type Props = { bills: BillRow[]; unit: DistanceUnit; currency: string };
type Range = "12" | "30" | "all";

const PANEL_HEIGHT = 150;
const MARGIN = { left: 52, right: 14, top: 12 };

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(Math.floor(el.clientWidth));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function Pills({
  options,
  value,
  onChange,
  label,
}: {
  options: [string, string][];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5 text-xs font-medium">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded-md px-2.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
            value === v ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function FuelChart({ bills, unit, currency }: Props) {
  const [range, setRange] = useState<Range>(bills.length > 30 ? "30" : "all");
  const [view, setView] = useState<"chart" | "table">("chart");
  const [hover, setHover] = useState<number | null>(null);
  const [wrapRef, width] = useWidth();

  const limit = range === "all" ? bills.length : Number(range);
  const rows = bills.slice(-limit);
  const showsFirstBill = rows.length > 0 && rows[0].no === 0;

  // Distance sits on the bill it was logged on, so bill 0 has no distance bar and the series starts at bill 1.
  const dist = rows.map((t) => (t.distanceKm === null ? null : kmToUnit(t.distanceKm, unit)));
  const cost = rows.map((t) => t.cost);

  const fmtDist = (v: number) => `${formatNumber(v, v < 10 ? 1 : 0)} ${unit}`;
  const fmtCost = (v: number) => formatMoney(v, currency, v < 10 && v % 1 ? 2 : 0);

  const plotW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const band = rows.length ? plotW / rows.length : 0;
  const xCenter = (i: number) => MARGIN.left + band * (i + 0.5);

  const hovered = hover !== null ? rows[hover] : undefined;
  // Park the tooltip beside the hovered column (right if it fits, else left) so it never covers the bar being read.
  const TIP_WIDTH = 240;
  let tipLeft = 0;
  if (hover !== null) {
    const colLeft = xCenter(hover) - band / 2;
    const colRight = xCenter(hover) + band / 2;
    const raw = colRight + 12 + TIP_WIDTH <= width ? colRight + 12 : colLeft - 12 - TIP_WIDTH;
    tipLeft = Math.min(Math.max(raw, 0), Math.max(0, width - TIP_WIDTH));
  }

  return (
    <section aria-labelledby="chart-title" className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="chart-title" className="text-lg font-semibold">
            Distance earned and what it cost
          </h2>
          <p className="mt-0.5 text-sm text-ink-2">
            Each column is one bill: what it cost, and the distance you rode since the previous bill.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {bills.length > 12 && (
            <Pills
              label="Bills shown"
              value={range}
              onChange={(v) => setRange(v as Range)}
              options={[["12", "Last 12"], ["30", "Last 30"], ["all", "All"]]}
            />
          )}
          <Pills
            label="View as"
            value={view}
            onChange={(v) => setView(v as "chart" | "table")}
            options={[["chart", "Chart"], ["table", "Table"]]}
          />
        </div>
      </div>

      {view === "table" ? (
        <div className="thin-scroll mt-4 max-h-[420px] overflow-auto rounded-lg border border-line">
          <table className="tnum w-full text-sm">
            <caption className="sr-only">Bills with the distance ridden since the previous bill</caption>
            <thead className="sticky top-0 bg-surface-2 text-left text-xs uppercase tracking-wide text-ink-2">
              <tr>
                <th className="px-3 py-2">Bill</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2 text-right">Cost</th>
                <th className="px-3 py-2 text-right">Distance earned</th>
                <th className="px-3 py-2 text-right">Cost per {unit}</th>
              </tr>
            </thead>
            <tbody>
              {[...rows].reverse().map((t) => (
                <tr key={t.no} className="border-t border-line">
                  <td className="px-3 py-2 font-medium">{t.no}</td>
                  <td className="px-3 py-2">{formatDate(t.filledOn)}</td>
                  <td className="px-3 py-2 text-right">{formatMoney(t.cost, currency)}</td>
                  <td className="px-3 py-2 text-right">
                    {t.distanceKm === null ? <span className="text-ink-2">-</span> : formatDistance(t.distanceKm, unit)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {t.costPerKm === null ? "-" : formatMoney(costPerUnit(t.costPerKm, unit), currency, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={wrapRef} className="relative mt-4" onPointerLeave={() => setHover(null)}>
          {width > 0 && rows.length > 0 && (
            <>
              <Panel
                title={`Distance earned (${unit})`}
                color="var(--series-distance)"
                values={dist}
                rows={rows}
                width={width}
                band={band}
                hover={hover}
                setHover={setHover}
                format={fmtDist}
                tickFormat={(v) => formatNumber(v, v < 10 && v % 1 ? 1 : 0)}
                avgWord="avg"
                showX={false}
                label={(t, v) =>
                  `Bill ${t.no}, ${formatDate(t.filledOn)}: ${
                    v !== null ? `${fmtDist(v)} since the previous bill` : t.no === 0 ? "no distance (it starts at bill 1)" : "no distance recorded"
                  }`
                }
              />
              <Panel
                title={`Cost (${currency})`}
                color="var(--series-cost)"
                values={cost}
                rows={rows}
                width={width}
                band={band}
                hover={hover}
                setHover={setHover}
                format={fmtCost}
                tickFormat={(v) => formatMoney(v, currency, 0)}
                avgWord="avg"
                showX
                label={(t, v) => `Bill ${t.no}, ${formatDate(t.filledOn)}: cost ${fmtCost(v ?? 0)}`}
              />

              {hovered && (
                <div
                  className="pointer-events-none absolute top-6 z-10 w-60 rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-lg"
                  style={{ left: tipLeft }}
                  role="status"
                >
                  <p className="text-xs text-ink-2">
                    Bill {hovered.no} · {formatDate(hovered.filledOn)}
                  </p>
                  <p className="mt-1.5 flex items-center gap-2">
                    <span className="h-0.5 w-3.5 rounded bg-[var(--series-distance)]" />
                    {hovered.distanceKm === null ? (
                      <span className="text-ink-2">{hovered.no === 0 ? "Distance starts at bill 1" : "No distance recorded"}</span>
                    ) : (
                      <>
                        <strong className="tnum">{formatDistance(hovered.distanceKm, unit)}</strong>
                        <span className="text-ink-2">since bill {hovered.no - 1}</span>
                      </>
                    )}
                  </p>
                  <p className="mt-1 flex items-center gap-2">
                    <span className="h-0.5 w-3.5 rounded bg-[var(--series-cost)]" />
                    <strong className="tnum">{formatMoney(hovered.cost, currency)}</strong>
                    <span className="text-ink-2">cost</span>
                  </p>
                  {hovered.costPerKm !== null && (
                    <p className="mt-1 text-xs text-ink-2">
                      <span className="tnum font-medium text-ink">{formatCostPerDistance(hovered.costPerKm, currency, unit)}</span>{" "}
                      on bill {hovered.no - 1}&apos;s fuel
                    </p>
                  )}
                </div>
              )}
            </>
          )}
          {width === 0 && <div style={{ height: PANEL_HEIGHT * 2 }} />}
        </div>
      )}

      {showsFirstBill && (
        <p className="mt-3 text-xs text-ink-2">
          Bill 0 only has a cost. Distance starts at bill 1: it is how far you rode on the previous bill&apos;s fuel.
        </p>
      )}
      {view === "table" && (
        <p className="mt-2 text-xs text-ink-2">
          Cost per {unit} on a row is the previous bill&apos;s cost divided by the distance on that row.
        </p>
      )}
    </section>
  );
}

type PanelProps = {
  title: string;
  color: string;
  values: (number | null)[];
  rows: BillRow[];
  width: number;
  band: number;
  hover: number | null;
  setHover: (i: number | null) => void;
  format: (v: number) => string;
  tickFormat: (v: number) => string;
  avgWord: string;
  showX: boolean;
  label: (t: BillRow, v: number | null) => string;
};

function Panel({ title, color, values, rows, width, band, hover, setHover, format, tickFormat, avgWord, showX, label }: PanelProps) {
  const bottom = showX ? 26 : 6;
  const height = PANEL_HEIGHT + (showX ? 18 : 0);
  const plotH = height - MARGIN.top - bottom;
  const baseline = MARGIN.top + plotH;

  const known = values.filter((v): v is number => v !== null);
  const scale = niceScale(Math.max(0, ...known), 4);
  const y = (v: number) => MARGIN.top + plotH * (1 - v / scale.max);

  const barW = Math.max(3, Math.min(24, band - 4));
  const labelEvery = Math.max(1, Math.ceil(26 / Math.max(band, 1)));
  const avg = known.length >= 2 ? known.reduce((a, b) => a + b, 0) / known.length : null;

  return (
    <figure className="m-0">
      <figcaption className="mb-1 flex items-center gap-2 text-xs font-medium text-ink-2">
        <span className="h-0.5 w-4 rounded" style={{ background: color }} aria-hidden="true" />
        {title}
      </figcaption>
      <svg width={width} height={height} role="group" aria-label={title} className="block overflow-visible">
        {scale.ticks.map((t) => (
          <g key={t}>
            <line
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={y(t)}
              y2={y(t)}
              stroke={t === 0 ? "var(--text-2)" : "var(--grid)"}
              strokeOpacity={t === 0 ? 0.45 : 1}
              strokeWidth="1"
              shapeRendering="crispEdges"
            />
            <text x={MARGIN.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--text-2)" className="tnum">
              {tickFormat(t)}
            </text>
          </g>
        ))}

        {rows.map((t, i) => {
          const v = values[i];
          const x = MARGIN.left + band * i;
          const active = hover === i;
          return (
            <g key={t.no}>
              {active && <rect x={x} y={MARGIN.top - 4} width={band} height={plotH + 4} fill="var(--surface-2)" />}
              {v !== null && (
                <path
                  d={columnPath(x + (band - barW) / 2, baseline, barW, baseline - y(v))}
                  fill={color}
                  opacity={hover === null || active ? 1 : 0.5}
                />
              )}
              {showX && i % labelEvery === 0 && (
                <text x={x + band / 2} y={baseline + 16} textAnchor="middle" fontSize="11" fill="var(--text-2)" className="tnum">
                  {t.no}
                </text>
              )}
            </g>
          );
        })}

        {avg !== null && (
          <g pointerEvents="none">
            <line
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={y(avg)}
              y2={y(avg)}
              stroke="var(--text-2)"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text
              x={width - MARGIN.right}
              y={y(avg) - 6}
              textAnchor="end"
              fontSize="11"
              fontWeight="600"
              fill="var(--text-2)"
              stroke="var(--surface)"
              strokeWidth="3"
              paintOrder="stroke"
              className="tnum"
            >
              {avgWord} {format(avg)}
            </text>
          </g>
        )}

        {showX && (
          <text x={MARGIN.left - 8} y={baseline + 16} textAnchor="end" fontSize="11" fill="var(--text-2)">
            Bill
          </text>
        )}

        {/* hit targets: full-height bands, so you never have to hit a thin bar */}
        {rows.map((t, i) => (
          <rect
            key={t.no}
            x={MARGIN.left + band * i}
            y={0}
            width={band}
            height={height}
            fill="transparent"
            tabIndex={0}
            role="img"
            aria-label={label(t, values[i])}
            onPointerEnter={() => setHover(i)}
            onPointerMove={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            style={{ outline: "none" }}
          />
        ))}
      </svg>
    </figure>
  );
}
