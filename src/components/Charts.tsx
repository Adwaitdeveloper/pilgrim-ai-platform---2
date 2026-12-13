import { useState } from 'react';

/* ============================================================================
 * PURE REACT + SVG + TAILWIND CHART SUITE
 * Zero external charting libraries — calibrated to Pilgrim Deep Teal (#0A5462)
 * & Warm Nude/Beige (#F7F3EE / #EFE8DF) visual design system.
 * ========================================================================== */

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
  sublabel?: string;
}

export function DonutChart({
  data,
  centerValue,
  centerLabel,
  size = 176,
  strokeWidth = 24,
  valueFormatter = (v: number) => `${v}%`,
}: {
  data: DonutSlice[];
  centerValue: string;
  centerLabel: string;
  size?: number;
  strokeWidth?: number;
  valueFormatter?: (v: number) => string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = Math.max(
    0.0001,
    data.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  );
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  let cumulativeFraction = 0;

  return (
    <div className="flex w-full flex-col items-center gap-4 overflow-hidden sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="max-w-full"
          role="img"
          aria-label={centerLabel}
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#EFE8DF"
            strokeWidth={strokeWidth}
          />
          {data.map((slice, idx) => {
            const fraction = Math.max(0, slice.value) / total;
            const dashLength = fraction * circumference;
            const dashOffset = -cumulativeFraction * circumference;
            cumulativeFraction += fraction;
            const isHovered = hoveredIdx === idx;

            return (
              <circle
                key={slice.label}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${Math.max(0, dashLength - 1.5)} ${circumference}`}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${cx} ${cy})`}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-lg font-bold tabular-nums text-[#1B2426]">
            {hoveredIdx !== null ? valueFormatter(data[hoveredIdx].value) : centerValue}
          </span>
          <span className="max-w-[96px] truncate text-[10px] font-medium uppercase tracking-wide text-[#5B6466]">
            {hoveredIdx !== null ? data[hoveredIdx].label : centerLabel}
          </span>
        </div>
      </div>

      <div className="w-full space-y-2">
        {data.map((slice, idx) => {
          const pct = Math.round((slice.value / total) * 100);
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={slice.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                isHovered ? 'bg-[#F7F3EE]' : 'bg-transparent'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#1B2426]">{slice.label}</p>
                  {slice.sublabel && (
                    <p className="truncate text-[10px] text-[#5B6466]">{slice.sublabel}</p>
                  )}
                </div>
              </div>
              <div className="shrink-0 text-right font-mono tabular-nums">
                <span className="font-semibold text-[#1B2426]">
                  {valueFormatter(slice.value)}
                </span>
                <span className="ml-1 text-[10px] text-[#5B6466]">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* HORIZONTAL STACKED BAR                                                     */
/* -------------------------------------------------------------------------- */

export interface StackedSegment {
  label: string;
  value: number;
  color: string;
}

export function HorizontalStackedBar({
  segments,
  height = 18,
  showLegend = true,
}: {
  segments: StackedSegment[];
  height?: number;
  showLegend?: boolean;
}) {
  const total = Math.max(
    1,
    segments.reduce((s, item) => s + Math.max(0, item.value), 0)
  );

  return (
    <div className="space-y-2">
      <div
        className="flex w-full overflow-hidden rounded-lg border border-[#E2D9CE] bg-[#EFE8DF]"
        style={{ height }}
        role="img"
        aria-label="Proportional breakdown bar"
      >
        {segments.map((seg) => {
          const pct = (seg.value / total) * 100;
          return (
            <div
              key={seg.label}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              title={`${seg.label}: ${seg.value}%`}
              className="flex items-center justify-center text-[10px] font-mono font-semibold text-white transition-all duration-300"
            >
              {pct >= 16 ? `${Math.round(pct)}%` : ''}
            </div>
          );
        })}
      </div>
      {showLegend && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#465154]">
          {segments.map((seg) => (
            <span key={seg.label} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: seg.color }}
              />
              <span>{seg.label}</span>
              <span className="font-mono font-semibold text-[#1B2426]">{seg.value}%</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* WATERFALL CHART (AOV & MARGIN ECONOMICS)                                   */
/* -------------------------------------------------------------------------- */

export interface WaterfallStep {
  label: string;
  delta: number;
  isTotal?: boolean;
  sublabel?: string;
}

export function WaterfallChart({
  steps,
  unitPrefix = '₹',
  height = 220,
}: {
  steps: WaterfallStep[];
  unitPrefix?: string;
  height?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  let running = 0;
  const computed = steps.map((step) => {
    if (step.isTotal) {
      const start = 0;
      const end = step.delta;
      return { ...step, start, end };
    }
    const start = running;
    const end = running + step.delta;
    running = end;
    return { ...step, start, end };
  });

  const maxVal = Math.max(
    100,
    ...computed.map((c) => Math.max(c.start, c.end))
  ) * 1.15;

  const width = 540;
  const padTop = 28;
  const padBottom = 46;
  const padLeft = 48;
  const padRight = 16;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const colW = plotW / Math.max(1, computed.length);
  const barW = Math.min(72, colW * 0.56);

  const yPos = (val: number) => padTop + plotH - (Math.max(0, val) / maxVal) * plotH;

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="AOV & Margin Waterfall Chart"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const val = Math.round(maxVal * frac);
          const y = yPos(val);
          return (
            <g key={frac}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#EFE8DF"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-[#5B6466] font-mono text-[9px]"
              >
                {unitPrefix}
                {val}
              </text>
            </g>
          );
        })}

        {computed.map((item, idx) => {
          const cx = padLeft + idx * colW + colW / 2;
          const x = cx - barW / 2;
          const topY = yPos(Math.max(item.start, item.end));
          const botY = yPos(Math.min(item.start, item.end));
          const barH = Math.max(4, botY - topY);

          const fill = item.isTotal
            ? '#0A5462'
            : item.delta < 0
              ? '#D97706'
              : idx === 0
                ? '#3E7A85'
                : '#059669';

          const next = computed[idx + 1];
          const connectorY = yPos(item.end);

          return (
            <g
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {next && (
                <line
                  x1={x + barW}
                  x2={padLeft + (idx + 1) * colW + colW / 2 - barW / 2}
                  y1={connectorY}
                  y2={connectorY}
                  stroke="#B8ADA1"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
              )}
              <rect
                x={x}
                y={topY}
                width={barW}
                height={barH}
                rx={5}
                fill={fill}
                opacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.65}
              />
              <text
                x={cx}
                y={topY - 6}
                textAnchor="middle"
                className="fill-[#1B2426] font-mono text-[10px] font-bold"
              >
                {item.isTotal
                  ? `${unitPrefix}${item.delta}`
                  : item.delta >= 0
                    ? `+${unitPrefix}${item.delta}`
                    : `−${unitPrefix}${Math.abs(item.delta)}`}
              </text>
              <text
                x={cx}
                y={height - 24}
                textAnchor="middle"
                className="fill-[#1B2426] text-[10px] font-semibold"
              >
                {item.label}
              </text>
              {item.sublabel && (
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-[#5B6466] text-[9px]"
                >
                  {item.sublabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5-AXIS BIOMARKER RADAR (SPIDER) CHART                                      */
/* -------------------------------------------------------------------------- */

export interface RadarAxisPoint {
  label: string;
  value: number; // 0..5
  baseline?: number; // healthy baseline (e.g. 1.2)
}

export function RadarChart({
  axes,
  maxValue = 5,
  size = 250,
}: {
  axes: RadarAxisPoint[];
  maxValue?: number;
  size?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.34;
  const count = Math.max(3, axes.length);

  const angleFor = (idx: number) => (Math.PI * 2 * idx) / count - Math.PI / 2;
  const pointFor = (idx: number, val: number) => {
    const r = (Math.max(0, Math.min(maxValue, val)) / maxValue) * maxR;
    const angle = angleFor(idx);
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const rings = [0.2, 0.4, 0.6, 0.8, 1];

  const dataPolygon = axes
    .map((a, idx) => {
      const p = pointFor(idx, a.value);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  const baselinePolygon = axes
    .map((a, idx) => {
      const p = pointFor(idx, a.baseline ?? 1.2);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex w-full flex-col items-center overflow-hidden">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-auto w-full max-w-[260px]"
        role="img"
        aria-label="5-Biomarker Clinical Radar Chart"
      >
        {/* Concentric grid pentagons */}
        {rings.map((frac) => {
          const pts = axes
            .map((_, idx) => {
              const p = pointFor(idx, maxValue * frac);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={frac}
              points={pts}
              fill={frac === 1 ? '#F7F3EE' : 'none'}
              stroke="#DDD3C7"
              strokeWidth={1}
            />
          );
        })}

        {/* Axis spokes */}
        {axes.map((axis, idx) => {
          const outer = pointFor(idx, maxValue);
          const labelR = maxR + 24;
          const angle = angleFor(idx);
          const lx = cx + labelR * Math.cos(angle);
          const ly = cy + labelR * Math.sin(angle);

          return (
            <g key={axis.label}>
              <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#DDD3C7" strokeWidth={1} />
              <text
                x={lx}
                y={ly}
                textAnchor={Math.abs(lx - cx) < 12 ? 'middle' : lx > cx ? 'start' : 'end'}
                dominantBaseline="middle"
                className="fill-[#1B2426] text-[9.5px] font-semibold"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        {/* Healthy Baseline Ring */}
        <polygon
          points={baselinePolygon}
          fill="#7A6222"
          fillOpacity={0.1}
          stroke="#7A6222"
          strokeDasharray="4 3"
          strokeWidth={1.5}
        />

        {/* Active Biomarker Severity Polygon */}
        <polygon
          points={dataPolygon}
          fill="#0A5462"
          fillOpacity={0.24}
          stroke="#0A5462"
          strokeWidth={2.2}
        />

        {/* Interactive Vertices */}
        {axes.map((axis, idx) => {
          const pt = pointFor(idx, axis.value);
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={axis.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 6 : 4}
                fill={axis.value >= 3.5 ? '#9A4315' : '#0A5462'}
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
              {isHovered && (
                <g>
                  <rect
                    x={pt.x - 24}
                    y={pt.y - 26}
                    width={48}
                    height={18}
                    rx={4}
                    fill="#1B2426"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 14}
                    textAnchor="middle"
                    className="fill-white font-mono text-[9.5px] font-semibold"
                  >
                    {axis.value.toFixed(1)}/5
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      <div className="mt-1 flex flex-wrap items-center justify-center gap-4 text-[10px] text-[#5B6466]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#0A5462]" />
          Detected Severity (0–5)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 border-t-2 border-dashed border-[#7A6222]" />
          Healthy Barrier Baseline (1.2)
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* GROUPED BAR CHART (ONLINE D2C % VS OFFLINE RETAIL %)                       */
/* -------------------------------------------------------------------------- */

export interface GroupedBarItem {
  id: string;
  label: string;
  primaryValue: number;
  secondaryValue: number;
}

export function GroupedBarChart({
  items,
  primaryLabel = 'Online D2C %',
  secondaryLabel = 'Offline Retail %',
  selectedId,
  onSelect,
  height = 200,
}: {
  items: GroupedBarItem[];
  primaryLabel?: string;
  secondaryLabel?: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
  height?: number;
}) {
  const width = 560;
  const padTop = 20;
  const padBottom = 34;
  const padLeft = 36;
  const padRight = 12;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxVal = 100;
  const groupW = plotW / Math.max(1, items.length);
  const barW = Math.min(18, groupW * 0.34);

  const yFor = (v: number) => padTop + plotH - (Math.min(maxVal, v) / maxVal) * plotH;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-end gap-4 text-[11px] text-[#465154]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#0A5462]" />
          {primaryLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" />
          {secondaryLabel}
        </span>
      </div>
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Online vs Offline Regional Channel Split"
        >
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={width - padRight}
                  y1={y}
                  y2={y}
                  stroke="#EFE8DF"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#5B6466] font-mono text-[9px]"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {items.map((item, idx) => {
            const gx = padLeft + idx * groupW;
            const cx = gx + groupW / 2;
            const isSelected = selectedId === item.id;
            const y1 = yFor(item.primaryValue);
            const y2 = yFor(item.secondaryValue);

            return (
              <g
                key={item.id}
                onClick={() => onSelect?.(item.id)}
                className={onSelect ? 'cursor-pointer' : undefined}
              >
                {isSelected && (
                  <rect
                    x={gx + 3}
                    y={padTop - 4}
                    width={groupW - 6}
                    height={plotH + 26}
                    rx={6}
                    fill="#E6F0F2"
                    fillOpacity={0.65}
                  />
                )}
                <rect
                  x={cx - barW - 2}
                  y={y1}
                  width={barW}
                  height={Math.max(2, padTop + plotH - y1)}
                  rx={3}
                  fill="#0A5462"
                />
                <rect
                  x={cx + 2}
                  y={y2}
                  width={barW}
                  height={Math.max(2, padTop + plotH - y2)}
                  rx={3}
                  fill="#D97706"
                />
                <text
                  x={cx}
                  y={height - 12}
                  textAnchor="middle"
                  className={`text-[9.5px] ${
                    isSelected ? 'fill-[#0A5462] font-bold' : 'fill-[#465154] font-medium'
                  }`}
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* AGE × CONCERN HEATMAP MATRIX                                               */
/* -------------------------------------------------------------------------- */

export interface HeatmapRow {
  rowLabel: string;
  values: number[]; // 0..100 intensity
}

export function HeatmapMatrix({
  columns,
  rows,
  unit = '%',
}: {
  columns: string[];
  rows: HeatmapRow[];
  unit?: string;
}) {
  const cellBg = (val: number) => {
    if (val >= 75) return 'bg-[#0A5462] text-white';
    if (val >= 55) return 'bg-[#297482] text-white';
    if (val >= 35) return 'bg-[#7BB0BA] text-[#1B2426]';
    if (val >= 20) return 'bg-[#CFE3E7] text-[#1B2426]';
    return 'bg-[#F7F3EE] text-[#5B6466]';
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-1 text-xs">
        <thead>
          <tr>
            <th className="px-2 py-1.5 text-left text-[10px] font-semibold uppercase tracking-wide text-[#5B6466]">
              Age Cohort
            </th>
            {columns.map((col) => (
              <th
                key={col}
                className="px-2 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-[#5B6466]"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.rowLabel}>
              <td className="whitespace-nowrap px-2 py-1.5 font-semibold text-[#1B2426]">
                {row.rowLabel}
              </td>
              {row.values.map((val, idx) => (
                <td key={`${row.rowLabel}-${columns[idx]}`} className="p-0.5">
                  <div
                    className={`flex h-9 items-center justify-center rounded-md font-mono text-[11px] font-semibold tabular-nums transition-transform hover:scale-[1.03] ${cellBg(
                      val
                    )}`}
                    title={`${row.rowLabel} · ${columns[idx]}: ${val}${unit}`}
                  >
                    {val}
                    {unit}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MEDALLION ETL FUNNEL FLOW (BRONZE -> SILVER -> GOLD)                       */
/* -------------------------------------------------------------------------- */

export interface FunnelStage {
  tier: string;
  title: string;
  count: number;
  subtitle: string;
  color: string;
}

export function MedallionFunnelChart({ stages }: { stages: FunnelStage[] }) {
  const maxCount = Math.max(1, ...stages.map((s) => s.count));

  return (
    <div className="space-y-3">
      {stages.map((stage, idx) => {
        const widthPct = Math.max(36, Math.round((stage.count / maxCount) * 100));
        const retentionPct =
          idx === 0 ? 100 : Math.round((stage.count / Math.max(1, stages[0].count)) * 100);

        return (
          <div key={stage.tier} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white"
                  style={{ backgroundColor: stage.color }}
                >
                  {stage.tier}
                </span>
                <span className="font-semibold text-[#1B2426]">{stage.title}</span>
              </div>
              <span className="font-mono font-bold tabular-nums text-[#1B2426]">
                {stage.count.toLocaleString('en-IN')} rows ({retentionPct}%)
              </span>
            </div>

            <div className="h-7 w-full overflow-hidden rounded-lg bg-[#EFE8DF] p-0.5">
              <div
                className="flex h-full items-center justify-between rounded-md px-3 text-[11px] font-medium text-white transition-all duration-500"
                style={{ width: `${widthPct}%`, backgroundColor: stage.color }}
              >
                <span className="truncate">{stage.subtitle}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* DUAL MULTI-LINE SPARKLINES (FAITHFULNESS % & LATENCY MS)                   */
/* -------------------------------------------------------------------------- */

export function DualSparklineChart({
  labels,
  primarySeries,
  secondarySeries,
  primaryLabel = 'Context Faithfulness (%)',
  secondaryLabel = 'P95 Retrieval Latency (ms)',
  height = 148,
}: {
  labels: string[];
  primarySeries: number[];
  secondarySeries: number[];
  primaryLabel?: string;
  secondaryLabel?: string;
  height?: number;
}) {
  const width = 460;
  const padX = 28;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2 - 14;

  const pMin = Math.min(90, ...primarySeries) - 1;
  const pMax = 100.5;
  const sMin = 0;
  const sMax = Math.max(30, ...secondarySeries) * 1.15;

  const xFor = (i: number) =>
    padX + (i / Math.max(1, primarySeries.length - 1)) * plotW;
  const yPrimary = (v: number) =>
    padY + plotH - ((v - pMin) / Math.max(1, pMax - pMin)) * plotH;
  const ySecondary = (v: number) =>
    padY + plotH - ((v - sMin) / Math.max(1, sMax - sMin)) * plotH;

  const pPath = primarySeries
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yPrimary(v).toFixed(1)}`)
    .join(' ');
  const sPath = secondarySeries
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${ySecondary(v).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A5462]">
          <span className="h-2 w-2 rounded-full bg-[#0A5462]" />
          {primaryLabel}:{' '}
          <span className="font-mono">{primarySeries[primarySeries.length - 1]?.toFixed(1)}%</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#D97706]">
          <span className="h-2 w-2 rounded-full bg-[#D97706]" />
          {secondaryLabel}:{' '}
          <span className="font-mono">
            {secondarySeries[secondarySeries.length - 1]?.toFixed(0)}ms
          </span>
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Faithfulness and Latency Trend Sparklines"
        >
        {[0, 0.5, 1].map((f) => {
          const y = padY + plotH * f;
          return (
            <line
              key={f}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#EFE8DF"
              strokeDasharray="3 3"
            />
          );
        })}

        <path d={pPath} fill="none" stroke="#0A5462" strokeWidth={2.5} strokeLinecap="round" />
        <path
          d={sPath}
          fill="none"
          stroke="#D97706"
          strokeWidth={2}
          strokeDasharray="5 3"
          strokeLinecap="round"
        />

        {primarySeries.map((v, i) => (
          <circle
            key={`p-${i}`}
            cx={xFor(i)}
            cy={yPrimary(v)}
            r={3.2}
            fill="#0A5462"
            stroke="#FFFFFF"
            strokeWidth={1.2}
          />
        ))}
        {secondarySeries.map((v, i) => (
          <circle
            key={`s-${i}`}
            cx={xFor(i)}
            cy={ySecondary(v)}
            r={3}
            fill="#D97706"
            stroke="#FFFFFF"
            strokeWidth={1.2}
          />
        ))}

        {labels.map((lbl, i) => (
          <text
            key={lbl}
            x={xFor(i)}
            y={height - 4}
            textAnchor="middle"
            className="fill-[#5B6466] font-mono text-[9px]"
          >
            {lbl}
          </text>
        ))}
      </svg>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* AREA COMPARISON CURVE (28-DAY RECOVERY & CUMULATIVE SPEND PROJECTION)      */
/* -------------------------------------------------------------------------- */

export interface AreaPoint {
  label: string;
  primary: number;
  secondary?: number;
}

export function AreaComparisonChart({
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#0A5462',
  secondaryColor = '#9A4315',
  ySuffix = '%',
  yPrefix = '',
  height = 195,
}: {
  data: AreaPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  ySuffix?: string;
  yPrefix?: string;
  height?: number;
}) {
  const width = 520;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allVals = data.flatMap((d) =>
    d.secondary !== undefined ? [d.primary, d.secondary] : [d.primary]
  );
  const maxVal = Math.max(10, ...allVals) * 1.12;
  const minVal = 0;

  const xFor = (i: number) =>
    padLeft + (i / Math.max(1, data.length - 1)) * plotW;
  const yFor = (v: number) =>
    padTop + plotH - ((v - minVal) / Math.max(1, maxVal - minVal)) * plotH;

  const primaryLine = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(d.primary).toFixed(1)}`)
    .join(' ');
  const primaryArea = `${primaryLine} L ${xFor(data.length - 1).toFixed(1)} ${(
    padTop + plotH
  ).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const hasSecondary = data.some((d) => d.secondary !== undefined);
  const secondaryLine = hasSecondary
    ? data
        .map(
          (d, i) =>
            `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(d.secondary ?? 0).toFixed(1)}`
        )
        .join(' ')
    : '';
  const secondaryArea = hasSecondary
    ? `${secondaryLine} L ${xFor(data.length - 1).toFixed(1)} ${(padTop + plotH).toFixed(
        1
      )} L ${xFor(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
    : '';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium">
        <span className="inline-flex items-center gap-1.5 text-[#1B2426]">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: primaryColor }} />
          {primaryLabel}
        </span>
        {hasSecondary && secondaryLabel && (
          <span className="inline-flex items-center gap-1.5 text-[#465154]">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: secondaryColor }}
            />
            {secondaryLabel}
          </span>
        )}
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label={primaryLabel}
        >
        {[0, 0.33, 0.66, 1].map((frac) => {
          const val = Math.round(maxVal * frac);
          const y = yFor(val);
          return (
            <g key={frac}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#EFE8DF"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-[#5B6466] font-mono text-[9px]"
              >
                {yPrefix}
                {val}
                {ySuffix}
              </text>
            </g>
          );
        })}

        {hasSecondary && (
          <>
            <path d={secondaryArea} fill={secondaryColor} fillOpacity={0.12} />
            <path
              d={secondaryLine}
              fill="none"
              stroke={secondaryColor}
              strokeWidth={2}
              strokeDasharray="5 3"
            />
          </>
        )}

        <path d={primaryArea} fill={primaryColor} fillOpacity={0.18} />
        <path d={primaryLine} fill="none" stroke={primaryColor} strokeWidth={2.5} />

        {data.map((d, i) => (
          <g key={d.label}>
            <circle
              cx={xFor(i)}
              cy={yFor(d.primary)}
              r={3.5}
              fill={primaryColor}
              stroke="#FFFFFF"
              strokeWidth={1.3}
            />
            {d.secondary !== undefined && (
              <circle
                cx={xFor(i)}
                cy={yFor(d.secondary)}
                r={3}
                fill={secondaryColor}
                stroke="#FFFFFF"
                strokeWidth={1.2}
              />
            )}
            <text
              x={xFor(i)}
              y={height - 8}
              textAnchor="middle"
              className="fill-[#5B6466] font-mono text-[9.5px]"
            >
              {d.label}
            </text>
          </g>
        ))}
      </svg>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ROI SEMI-CIRCLE GAUGE (FINOPS COST VS SAVINGS)                             */
/* -------------------------------------------------------------------------- */

export function RoiGaugeChart({
  roiMultiple,
  spendLabel,
  returnLabel,
}: {
  roiMultiple: number;
  spendLabel: string;
  returnLabel: string;
}) {
  const clamped = Math.max(0, Math.min(250, roiMultiple));
  const fillFraction = clamped / 250;
  const r = 74;
  const cx = 100;
  const cy = 94;
  const arcLen = Math.PI * r;

  return (
    <div className="flex flex-col items-center">
      <svg
        width={200}
        height={116}
        viewBox="0 0 200 116"
        role="img"
        aria-label={`Projected ROI ${roiMultiple}x`}
      >
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#EFE8DF"
          strokeWidth={16}
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#0A5462"
          strokeWidth={16}
          strokeLinecap="round"
          strokeDasharray={`${arcLen * fillFraction} ${arcLen}`}
        />
        <text
          x={cx}
          y={cy - 14}
          textAnchor="middle"
          className="fill-[#0A5462] font-mono text-2xl font-bold"
        >
          {roiMultiple}x
        </text>
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          className="fill-[#5B6466] text-[10px] font-semibold uppercase tracking-wide"
        >
          Net AI ROI Multiple
        </text>
      </svg>
      <div className="mt-1 flex w-full items-center justify-between border-t border-[#EFE8DF] pt-2 text-[11px]">
        <div>
          <p className="text-[#5B6466]">AI API Spend</p>
          <p className="font-mono font-bold text-[#9A4315]">{spendLabel}</p>
        </div>
        <div className="text-right">
          <p className="text-[#5B6466]">Monthly Value Created</p>
          <p className="font-mono font-bold text-[#0A5462]">{returnLabel}</p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* RL BANDIT POSTERIOR WIN-RATE & CONVERGENCE CHART (PURE SVG)                */
/* -------------------------------------------------------------------------- */

export interface BanditArmChartRow {
  armId: string;
  label: string;
  meanPct: number;
  ciLowerPct: number;
  ciUpperPct: number;
  alpha: number;
  beta: number;
  pulls: number;
  color: string;
}

export interface BanditConvergencePoint {
  step: number;
  cumulativeWinRatePct: number;
  reward: 0 | 1;
  armShortName: string;
}

export function BanditPosteriorChart({
  arms,
  convergence,
  height = 175,
}: {
  arms: BanditArmChartRow[];
  convergence: BanditConvergencePoint[];
  height?: number;
}) {
  const [hoveredArm, setHoveredArm] = useState<string | null>(null);

  // Left/top SVG: horizontal bar + 95% CI error whisker chart for each arm
  const barSvgW = 540;
  const rowH = 34;
  const padL = 132;
  const padR = 68;
  const padT = 18;
  const padB = 22;
  const barSvgH = padT + arms.length * rowH + padB;
  const plotW = barSvgW - padL - padR;
  const xPct = (pct: number) => padL + (Math.max(0, Math.min(100, pct)) / 100) * plotW;

  // Convergence SVG: step-by-step cumulative acceptance rate + individual reward markers
  const convW = 540;
  const convPadL = 42;
  const convPadR = 18;
  const convPadT = 18;
  const convPadB = 28;
  const convPlotW = convW - convPadL - convPadR;
  const convPlotH = height - convPadT - convPadB;

  const points =
    convergence.length > 0
      ? [{ step: 0, cumulativeWinRatePct: 50, reward: 1 as 0 | 1, armShortName: 'Prior' }, ...convergence]
      : [
          { step: 0, cumulativeWinRatePct: 50, reward: 1 as 0 | 1, armShortName: 'Prior' },
        ];

  const cxFor = (idx: number) =>
    points.length <= 1
      ? convPadL + convPlotW / 2
      : convPadL + (idx / (points.length - 1)) * convPlotW;
  const cyFor = (pct: number) =>
    convPadT + convPlotH - (Math.max(0, Math.min(100, pct)) / 100) * convPlotH;

  const convPath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${cxFor(i).toFixed(1)} ${cyFor(pt.cumulativeWinRatePct).toFixed(1)}`)
    .join(' ');
  const convArea =
    points.length > 1
      ? `${convPath} L ${cxFor(points.length - 1).toFixed(1)} ${(convPadT + convPlotH).toFixed(
          1
        )} L ${cxFor(0).toFixed(1)} ${(convPadT + convPlotH).toFixed(1)} Z`
      : '';

  return (
    <div className="space-y-5">
      {/* 1. Per-Arm Beta(alpha, beta) Posterior Win Probability & 95% CI */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-[#0A5462]">
            Arm Posterior Win Probability (Beta Mean &amp; 95% CI)
          </span>
          <span className="font-mono text-slate-500">Prior: Beta(1, 1) = 50.0%</span>
        </div>
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${barSvgW} ${barSvgH}`}
            className="h-auto w-full"
            role="img"
            aria-label="Contextual Bandit Arm Posterior Win Rates"
          >
            {[0, 25, 50, 75, 100].map((tick) => {
              const x = xPct(tick);
              return (
                <g key={tick}>
                  <line
                    x1={x}
                    x2={x}
                    y1={padT - 4}
                    y2={barSvgH - padB}
                    stroke={tick === 50 ? '#C9BEB1' : '#EFE8DF'}
                    strokeDasharray={tick === 50 ? '4 3' : '2 3'}
                  />
                  <text
                    x={x}
                    y={barSvgH - 6}
                    textAnchor="middle"
                    className="fill-[#5B6466] font-mono text-[9px]"
                  >
                    {tick}%
                  </text>
                </g>
              );
            })}

            {arms.map((arm, idx) => {
              const y = padT + idx * rowH;
              const midY = y + rowH / 2 - 2;
              const isHovered = hoveredArm === arm.armId;
              const barEnd = xPct(arm.meanPct);
              const ciLowX = xPct(arm.ciLowerPct);
              const ciHighX = xPct(arm.ciUpperPct);

              return (
                <g
                  key={arm.armId}
                  onMouseEnter={() => setHoveredArm(arm.armId)}
                  onMouseLeave={() => setHoveredArm(null)}
                  className="cursor-pointer"
                >
                  <text
                    x={padL - 8}
                    y={midY + 3}
                    textAnchor="end"
                    className={`text-[10.5px] ${
                      isHovered ? 'fill-[#0A5462] font-bold' : 'fill-[#1B2426] font-semibold'
                    }`}
                  >
                    {arm.label}
                  </text>

                  {/* Track */}
                  <rect
                    x={padL}
                    y={midY - 7}
                    width={plotW}
                    height={14}
                    rx={4}
                    fill="#F7F3EE"
                    stroke="#E2D9CE"
                    strokeWidth={0.8}
                  />

                  {/* Posterior mean bar */}
                  <rect
                    x={padL}
                    y={midY - 7}
                    width={Math.max(3, barEnd - padL)}
                    height={14}
                    rx={4}
                    fill={arm.color}
                    opacity={hoveredArm === null || isHovered ? 0.9 : 0.45}
                  />

                  {/* 95% Credible Interval whisker */}
                  <line
                    x1={ciLowX}
                    x2={ciHighX}
                    y1={midY}
                    y2={midY}
                    stroke="#1B2426"
                    strokeWidth={1.6}
                  />
                  <line
                    x1={ciLowX}
                    x2={ciLowX}
                    y1={midY - 4}
                    y2={midY + 4}
                    stroke="#1B2426"
                    strokeWidth={1.5}
                  />
                  <line
                    x1={ciHighX}
                    x2={ciHighX}
                    y1={midY - 4}
                    y2={midY + 4}
                    stroke="#1B2426"
                    strokeWidth={1.5}
                  />

                  {/* Posterior Mean % + Beta params */}
                  <text
                    x={barSvgW - padR + 8}
                    y={midY + 3}
                    textAnchor="start"
                    className="fill-[#1B2426] font-mono text-[10px] font-bold"
                  >
                    {arm.meanPct.toFixed(0)}%
                  </text>
                  <text
                    x={barSvgW - 4}
                    y={midY + 3}
                    textAnchor="end"
                    className="fill-[#5B6466] font-mono text-[8.5px]"
                  >
                    ({arm.alpha},{arm.beta})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 2. Online Policy Convergence Curve */}
      <div className="space-y-1.5 border-t border-[#E2D9CE] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-[#0A5462]">
            Online Policy Convergence (Cumulative Acceptance Rate %)
          </span>
          <div className="flex items-center gap-3 text-[10px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#059669]" />
              +1 Accept
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#D97706]" />
              0 Swap/Reject
            </span>
          </div>
        </div>

        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${convW} ${height}`}
            className="h-auto w-full"
            role="img"
            aria-label="Online Bandit Convergence Curve"
          >
            {[0, 25, 50, 75, 100].map((tick) => {
              const y = cyFor(tick);
              return (
                <g key={tick}>
                  <line
                    x1={convPadL}
                    x2={convW - convPadR}
                    y1={y}
                    y2={y}
                    stroke={tick === 50 ? '#D4C8BA' : '#EFE8DF'}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={convPadL - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-[#5B6466] font-mono text-[9px]"
                  >
                    {tick}%
                  </text>
                </g>
              );
            })}

            {convArea && <path d={convArea} fill="#0A5462" fillOpacity={0.14} />}
            {points.length > 1 && (
              <path
                d={convPath}
                fill="none"
                stroke="#0A5462"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {points.map((pt, i) => {
              const cx = cxFor(i);
              const cy = cyFor(pt.cumulativeWinRatePct);
              const dotFill =
                i === 0 ? '#64748B' : pt.reward === 1 ? '#059669' : '#D97706';
              const showStepLabel =
                points.length <= 10 || i === 0 || i === points.length - 1 || i % Math.ceil(points.length / 8) === 0;
              return (
                <g key={`step-${pt.step}-${i}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={i === 0 ? 3.2 : 4}
                    fill={dotFill}
                    stroke="#FFFFFF"
                    strokeWidth={1.4}
                  >
                    <title>
                      {i === 0
                        ? 'Step 0: Uniform Beta(1,1) Prior (50%)'
                        : `Step ${pt.step}: ${pt.armShortName} (${pt.reward === 1 ? '+1 Accept' : '0 Swap'}) → ${pt.cumulativeWinRatePct}%`}
                    </title>
                  </circle>
                  {showStepLabel && (
                    <text
                      x={cx}
                      y={height - 7}
                      textAnchor="middle"
                      className="fill-[#5B6466] font-mono text-[9px]"
                    >
                      t={pt.step}
                    </text>
                  )}
                </g>
              );
            })}

            {convergence.length === 0 && (
              <text
                x={convPadL + convPlotW / 2}
                y={convPadT + convPlotH / 2 - 14}
                textAnchor="middle"
                className="fill-[#5B6466] text-[10.5px] font-medium"
              >
                Awaiting first Accept (+1) or Swap (0) feedback in Storefront Studio
              </text>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* REFERENCE DASHBOARD PRIMITIVES (#2B6E7D DEEP TEAL + #9CE070 LIME GREEN)    */
/* -------------------------------------------------------------------------- */

export function ReferenceRingProgress({
  percentage,
  label,
  sublabel,
  size = 152,
  strokeWidth = 20,
}: {
  percentage: number;
  label?: string;
  sublabel?: string;
  size?: number;
  strokeWidth?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const r = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  const dash = (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={label ?? `${clamped}%`}
        >
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#2B6E7D"
            strokeWidth={strokeWidth}
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="butt"
            transform={`rotate(-90 ${cx} ${cy})`}
            className="transition-all duration-500"
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-bold tabular-nums text-[#134A5E]">{clamped}%</span>
          {sublabel && (
            <span className="mt-0.5 max-w-[92px] truncate text-[10px] font-medium text-slate-400">
              {sublabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export interface ProgressBarRow {
  label: string;
  valuePct: number;
  displayValue: string;
}

export function ReferenceProgressBars({ rows }: { rows: ProgressBarRow[] }) {
  return (
    <div className="space-y-3.5 py-1">
      {rows.slice(0, 4).map((row, idx) => {
        const fill = idx % 2 === 0 ? '#9CE070' : '#2B6E7D';
        const pct = Math.max(4, Math.min(100, Math.round(row.valuePct)));
        return (
          <div key={row.label} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="min-w-0 truncate font-medium text-slate-700">{row.label}</span>
              <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-slate-700">
                {row.displayValue}
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-xs bg-[#E5E7EB]">
              <div
                className="h-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: fill }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface ReferenceBarPair {
  id: string;
  label: string;
  limeValue: number;
  tealValue: number;
}

export function ReferenceBarChart({
  items,
  limeLabel,
  tealLabel,
  selectedId,
  onSelect,
  height = 205,
  ySuffix = '%',
}: {
  items: ReferenceBarPair[];
  limeLabel: string;
  tealLabel: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
  height?: number;
  ySuffix?: string;
}) {
  const width = 520;
  const padL = 38;
  const padR = 14;
  const padT = 16;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(
    10,
    ...items.flatMap((it) => [it.limeValue, it.tealValue])
  );
  const ceilMax = maxVal <= 100 && ySuffix === '%' ? 100 : Math.ceil(maxVal * 1.15);
  const groupW = plotW / Math.max(1, items.length);
  const barW = Math.min(20, groupW * 0.34);
  const yFor = (v: number) => padT + plotH - (Math.max(0, v) / Math.max(1, ceilMax)) * plotH;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label={`${limeLabel} vs ${tealLabel}`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const val = Math.round(ceilMax * frac);
            const y = yFor(val);
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeWidth={1}
                />
                <text
                  x={padL - 7}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[9.5px]"
                >
                  {val}
                  {ySuffix}
                </text>
              </g>
            );
          })}

          {items.map((item, idx) => {
            const gx = padL + idx * groupW;
            const cx = gx + groupW / 2;
            const isSelected = selectedId === item.id;
            const yLime = yFor(item.limeValue);
            const yTeal = yFor(item.tealValue);
            return (
              <g
                key={item.id}
                onClick={() => onSelect?.(item.id)}
                className={onSelect ? 'cursor-pointer' : undefined}
              >
                {isSelected && (
                  <rect
                    x={gx + 3}
                    y={padT - 4}
                    width={groupW - 6}
                    height={plotH + 26}
                    rx={2}
                    fill="#F1F5F9"
                  />
                )}
                <rect
                  x={cx - barW - 2}
                  y={yLime}
                  width={barW}
                  height={Math.max(2, padT + plotH - yLime)}
                  fill="#9CE070"
                />
                <rect
                  x={cx + 2}
                  y={yTeal}
                  width={barW}
                  height={Math.max(2, padT + plotH - yTeal)}
                  fill="#2B6E7D"
                />
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[9.5px] ${
                    isSelected ? 'fill-[#134A5E] font-bold' : 'fill-slate-500 font-medium'
                  }`}
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-xs bg-[#9CE070]" />
          {limeLabel}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-xs bg-[#2B6E7D]" />
          {tealLabel}
        </span>
      </div>
    </div>
  );
}

export interface ReferenceTrendPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

export function ReferenceTrendLineChart({
  data,
  primaryLabel,
  secondaryLabel,
  ySuffix = '%',
  height = 205,
}: {
  data: ReferenceTrendPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  ySuffix?: string;
  height?: number;
}) {
  const width = 540;
  const padL = 40;
  const padR = 18;
  const padT = 18;
  const padB = 32;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const vals = data.flatMap((d) =>
    d.secondaryValue !== undefined ? [d.value, d.secondaryValue] : [d.value]
  );
  const maxVal = Math.max(10, ...vals);
  const ceilMax = maxVal <= 100 && ySuffix === '%' ? 100 : Math.ceil(maxVal * 1.15);

  const xFor = (i: number) =>
    data.length <= 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW;
  const yFor = (v: number) =>
    padT + plotH - (Math.max(0, v) / Math.max(1, ceilMax)) * plotH;

  const primaryPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(d.value).toFixed(1)}`)
    .join(' ');
  const hasSecondary = data.some((d) => d.secondaryValue !== undefined);
  const secondaryPath = hasSecondary
    ? data
        .map(
          (d, i) =>
            `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(d.secondaryValue ?? 0).toFixed(1)}`
        )
        .join(' ')
    : '';

  return (
    <div className="space-y-3">
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label={primaryLabel}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const val = Math.round(ceilMax * frac);
            const y = yFor(val);
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeWidth={1}
                />
                <text
                  x={padL - 7}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[9.5px]"
                >
                  {val}
                  {ySuffix}
                </text>
              </g>
            );
          })}

          {hasSecondary && data.length > 1 && (
            <path
              d={secondaryPath}
              fill="none"
              stroke="#2B6E7D"
              strokeWidth={2}
              strokeDasharray="4 3"
              strokeLinecap="round"
            />
          )}

          {data.length > 1 && (
            <path
              d={primaryPath}
              fill="none"
              stroke="#9CE070"
              strokeWidth={2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {data.map((d, i) => (
            <g key={`${d.label}-${i}`}>
              {d.secondaryValue !== undefined && (
                <circle
                  cx={xFor(i)}
                  cy={yFor(d.secondaryValue)}
                  r={3.5}
                  fill="#2B6E7D"
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
              )}
              <circle
                cx={xFor(i)}
                cy={yFor(d.value)}
                r={4.5}
                fill="#FFFFFF"
                stroke="#9CE070"
                strokeWidth={2.5}
              >
                <title>
                  {d.label}: {d.value}
                  {ySuffix}
                </title>
              </circle>
              <text
                x={xFor(i)}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[9.5px]"
              >
                {d.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-xs bg-[#9CE070]" />
          {primaryLabel}
        </span>
        {hasSecondary && secondaryLabel && (
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-xs bg-[#2B6E7D]" />
            {secondaryLabel}
          </span>
        )}
      </div>
    </div>
  );
}


