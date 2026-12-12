import { useId, useState } from 'react';
import { AnalyticsChartSpec } from '../../analytics/AnalyticsDataAggregator';

interface AnalyticsChartProps {
  chart: AnalyticsChartSpec;
  reducedMotion?: boolean;
}

interface TooltipState {
  label: string;
  lines: string[];
  xPct: number;
  yPct: number;
}

function formatChartVal(val: number | null | undefined, unit: string): string {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return 'Unavailable';
  }
  const clean = Math.abs(val) >= 100 ? Math.round(val).toString() : (Math.round(val * 10) / 10).toString();
  return unit ? `${clean} ${unit}` : clean;
}

export function AnalyticsChart({ chart, reducedMotion = false }: AnalyticsChartProps) {
  const [showTable, setShowTable] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const titleId = useId();
  const descId = useId();

  const width = 460;
  const height = 220;
  const padLeft = 52;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues: number[] = [];
  for (const d of chart.data) {
    if (chart.kind === 'stacked_bar') {
      const sum = chart.series.reduce((s, ser) => s + (d.values[ser.key] ?? 0), 0);
      if (Number.isFinite(sum) && sum > 0) allValues.push(sum);
    } else {
      for (const ser of chart.series) {
        const v = d.values[ser.key];
        if (typeof v === 'number' && Number.isFinite(v)) {
          allValues.push(v);
        }
      }
    }
  }

  const rawMin = chart.minY ?? (allValues.length > 0 ? Math.min(0, ...allValues) : 0);
  const rawMax =
    chart.maxY ??
    (allValues.length > 0 ? Math.max(rawMin + 1, Math.max(...allValues) * 1.12) : 100);
  const yMin = rawMin;
  const yMax = rawMax <= yMin ? yMin + 10 : rawMax;
  const ySpan = yMax - yMin;

  const yToPx = (val: number): number => {
    const clamped = Math.max(yMin, Math.min(yMax, val));
    return padTop + plotH - ((clamped - yMin) / ySpan) * plotH;
  };

  const renderCartesian = () => {
    const count = Math.max(1, chart.data.length);
    const ticks = 4;
    const gridLines = Array.from({ length: ticks + 1 }, (_, i) => {
      const ratio = i / ticks;
      const val = yMin + ySpan * ratio;
      const y = padTop + plotH - ratio * plotH;
      return { val, y };
    });

    const slotW = plotW / count;

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
        className="w-full h-auto block select-none"
      >
        <title id={titleId}>{chart.title}</title>
        <desc id={descId}>{`${chart.subtitle}. ${chart.yAxisLabel}.`}</desc>

        {/* Horizontal gridlines & Y ticks */}
        {gridLines.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={padLeft}
              y1={tick.y}
              x2={width - padRight}
              y2={tick.y}
              stroke="#3B3128"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <text
              x={padLeft - 6}
              y={tick.y + 3}
              textAnchor="end"
              fill="#A8A29E"
              fontSize={9}
              fontFamily="var(--font-mono)"
            >
              {Math.abs(tick.val) >= 100
                ? Math.round(tick.val)
                : Math.round(tick.val * 10) / 10}
            </text>
          </g>
        ))}

        {/* Axes */}
        <line
          x1={padLeft}
          y1={padTop}
          x2={padLeft}
          y2={padTop + plotH}
          stroke="#8C6239"
          strokeWidth={1.2}
        />
        <line
          x1={padLeft}
          y1={padTop + plotH}
          x2={width - padRight}
          y2={padTop + plotH}
          stroke="#8C6239"
          strokeWidth={1.2}
        />

        {/* Y Axis Label */}
        <text
          x={12}
          y={padTop + plotH / 2}
          transform={`rotate(-90 12 ${padTop + plotH / 2})`}
          textAnchor="middle"
          fill="#D48349"
          fontSize={9}
          fontFamily="var(--font-mono)"
        >
          {chart.yAxisLabel}
        </text>

        {/* Data geometry */}
        {chart.kind === 'line' &&
          chart.series.map((ser) => {
            const pts = chart.data
              .map((d, idx) => {
                const v = d.values[ser.key];
                if (typeof v !== 'number' || !Number.isFinite(v)) return null;
                const x = padLeft + slotW * idx + slotW / 2;
                const y = yToPx(v);
                return { x, y, v, d };
              })
              .filter((p): p is NonNullable<typeof p> => p !== null);

            const pathD = pts
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
              .join(' ');

            return (
              <g key={ser.key}>
                {pts.length > 1 && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={ser.color}
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                  />
                )}
                {pts.map((p, idx) => (
                  <circle
                    key={idx}
                    cx={p.x}
                    cy={p.y}
                    r={4.2}
                    fill={ser.color}
                    stroke="#14110F"
                    strokeWidth={1.5}
                    tabIndex={0}
                    className="cursor-pointer outline-none"
                    onMouseEnter={() =>
                      setTooltip({
                        label: p.d.label,
                        lines: [
                          `${ser.label}: ${formatChartVal(p.v, ser.unit)}`,
                          ...(p.d.note ? [p.d.note] : []),
                        ],
                        xPct: (p.x / width) * 100,
                        yPct: (p.y / height) * 100,
                      })
                    }
                    onFocus={() =>
                      setTooltip({
                        label: p.d.label,
                        lines: [
                          `${ser.label}: ${formatChartVal(p.v, ser.unit)}`,
                          ...(p.d.note ? [p.d.note] : []),
                        ],
                        xPct: (p.x / width) * 100,
                        yPct: (p.y / height) * 100,
                      })
                    }
                    onMouseLeave={() => setTooltip(null)}
                    onBlur={() => setTooltip(null)}
                  />
                ))}
              </g>
            );
          })}

        {(chart.kind === 'bar' || chart.kind === 'grouped_bar') &&
          chart.data.map((d, idx) => {
            const groupW = Math.min(54, slotW * 0.72);
            const barW = Math.max(8, (groupW - (chart.series.length - 1) * 3) / chart.series.length);
            const groupLeft = padLeft + slotW * idx + (slotW - groupW) / 2;

            return (
              <g key={idx}>
                {chart.series.map((ser, sIdx) => {
                  const v = d.values[ser.key];
                  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
                  const bx = groupLeft + sIdx * (barW + 3);
                  const by = yToPx(v);
                  const bh = Math.max(2, padTop + plotH - by);
                  return (
                    <rect
                      key={ser.key}
                      x={bx}
                      y={by}
                      width={barW}
                      height={bh}
                      fill={ser.color}
                      rx={1}
                      tabIndex={0}
                      className={`cursor-pointer outline-none ${
                        reducedMotion ? '' : 'transition-opacity duration-150 hover:opacity-85'
                      }`}
                      onMouseEnter={() =>
                        setTooltip({
                          label: d.label,
                          lines: [
                            ...chart.series.map(
                              (s) => `${s.label}: ${formatChartVal(d.values[s.key], s.unit)}`,
                            ),
                            ...(d.note ? [d.note] : []),
                          ],
                          xPct: ((bx + barW / 2) / width) * 100,
                          yPct: (by / height) * 100,
                        })
                      }
                      onFocus={() =>
                        setTooltip({
                          label: d.label,
                          lines: [
                            ...chart.series.map(
                              (s) => `${s.label}: ${formatChartVal(d.values[s.key], s.unit)}`,
                            ),
                            ...(d.note ? [d.note] : []),
                          ],
                          xPct: ((bx + barW / 2) / width) * 100,
                          yPct: (by / height) * 100,
                        })
                      }
                      onMouseLeave={() => setTooltip(null)}
                      onBlur={() => setTooltip(null)}
                    />
                  );
                })}
              </g>
            );
          })}

        {chart.kind === 'stacked_bar' &&
          chart.data.map((d, idx) => {
            const barW = Math.min(46, slotW * 0.56);
            const bx = padLeft + slotW * idx + (slotW - barW) / 2;
            let runningVal = yMin;

            return (
              <g key={idx}>
                {chart.series.map((ser) => {
                  const v = d.values[ser.key];
                  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return null;
                  const segBottom = yToPx(runningVal);
                  runningVal += v;
                  const segTop = yToPx(runningVal);
                  const segH = Math.max(1, segBottom - segTop);
                  return (
                    <rect
                      key={ser.key}
                      x={bx}
                      y={segTop}
                      width={barW}
                      height={segH}
                      fill={ser.color}
                      tabIndex={0}
                      className="cursor-pointer outline-none"
                      onMouseEnter={() =>
                        setTooltip({
                          label: d.label,
                          lines: chart.series.map(
                            (s) => `${s.label}: ${formatChartVal(d.values[s.key], s.unit)}`,
                          ),
                          xPct: ((bx + barW / 2) / width) * 100,
                          yPct: (segTop / height) * 100,
                        })
                      }
                      onFocus={() =>
                        setTooltip({
                          label: d.label,
                          lines: chart.series.map(
                            (s) => `${s.label}: ${formatChartVal(d.values[s.key], s.unit)}`,
                          ),
                          xPct: ((bx + barW / 2) / width) * 100,
                          yPct: (segTop / height) * 100,
                        })
                      }
                      onMouseLeave={() => setTooltip(null)}
                      onBlur={() => setTooltip(null)}
                    />
                  );
                })}
              </g>
            );
          })}

        {/* X Labels */}
        {chart.data.map((d, idx) => {
          const x = padLeft + slotW * idx + slotW / 2;
          const lbl = d.shortLabel ?? d.label;
          return (
            <text
              key={idx}
              x={x}
              y={padTop + plotH + 15}
              textAnchor="middle"
              fill="#D6D3D1"
              fontSize={9}
              fontFamily="var(--font-mono)"
            >
              {lbl.length > 12 ? `${lbl.slice(0, 11)}…` : lbl}
            </text>
          );
        })}

        <text
          x={padLeft + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          fill="#A8A29E"
          fontSize={9}
          fontFamily="var(--font-sans)"
        >
          {chart.xAxisLabel}
        </text>
      </svg>
    );
  };

  const renderDoughnut = () => {
    const unlocked = chart.data[0]?.values.count ?? 0;
    const locked = chart.data[1]?.values.count ?? 0;
    const total = Math.max(1, unlocked + locked);
    const pct = Math.round((unlocked / total) * 100);
    const radius = 58;
    const cx = 120;
    const cy = 96;
    const circumference = 2 * Math.PI * radius;
    const unlockedLen = (unlocked / total) * circumference;

    return (
      <div className="flex flex-col sm:flex-row items-center justify-center gap-5 py-2">
        <svg
          viewBox="0 0 240 192"
          role="img"
          aria-labelledby={`${titleId} ${descId}`}
          className="w-48 h-40 shrink-0 select-none"
        >
          <title id={titleId}>{chart.title}</title>
          <desc id={descId}>{`${unlocked} of ${total} achievements unlocked (${pct}%).`}</desc>

          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#292524"
            strokeWidth={22}
          />
          {unlocked > 0 && (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#E3A857"
              strokeWidth={22}
              strokeDasharray={`${unlockedLen} ${circumference}`}
              transform={`rotate(-90 ${cx} ${cy})`}
              tabIndex={0}
              className="cursor-pointer outline-none"
              onMouseEnter={() =>
                setTooltip({
                  label: 'Achievement Completion',
                  lines: [`Unlocked: ${unlocked} (${pct}%)`, `Locked: ${locked}`],
                  xPct: 50,
                  yPct: 35,
                })
              }
              onMouseLeave={() => setTooltip(null)}
            />
          )}
          <text
            x={cx}
            y={cy - 4}
            textAnchor="middle"
            fill="#FEF3C7"
            fontSize={22}
            fontWeight="bold"
            fontFamily="var(--font-mono)"
          >
            {pct}%
          </text>
          <text
            x={cx}
            y={cy + 14}
            textAnchor="middle"
            fill="#D48349"
            fontSize={10}
            fontFamily="var(--font-mono)"
          >
            {unlocked}/{total}
          </text>
        </svg>

        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-[#E3A857] inline-block" />
            <span className="text-stone-200 font-medium">Unlocked:</span>
            <span className="font-mono-tabular text-amber-300 font-bold">{unlocked}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-[#292524] border border-stone-600 inline-block" />
            <span className="text-stone-400 font-medium">Locked:</span>
            <span className="font-mono-tabular text-stone-300 font-bold">{locked}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <article className="relative border border-[#8C6239]/70 bg-[#14100D]/95 p-4 space-y-3 flex flex-col">
      <header className="flex items-start justify-between gap-2 border-b border-stone-800/80 pb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#D48349] font-bold">
              {chart.numberLabel}
            </span>
            {chart.unit && (
              <span className="font-mono-tabular text-[10px] px-1.5 py-0.5 bg-[#1E1712] border border-stone-800 text-stone-400">
                Unit: {chart.unit}
              </span>
            )}
          </div>
          <h4 className="font-display text-sm font-bold text-stone-100 mt-0.5">{chart.title}</h4>
          <p className="text-[11px] text-stone-400 leading-snug">{chart.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          aria-expanded={showTable}
          className="shrink-0 px-2 py-1 text-[10px] font-mono-tabular uppercase tracking-wider border border-stone-700 hover:border-[#D48349] bg-[#1B1612] text-stone-300 hover:text-amber-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          {showTable ? 'Chart View' : 'Data Table'}
        </button>
      </header>

      {/* Legend */}
      {chart.series.length > 1 && chart.kind !== 'doughnut' && (
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          {chart.series.map((ser) => (
            <span key={ser.key} className="inline-flex items-center gap-1.5 text-stone-300">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 inline-block"
                style={{ backgroundColor: ser.color }}
              />
              {ser.label} ({ser.unit})
            </span>
          ))}
        </div>
      )}

      {!chart.hasData ? (
        <div className="flex-1 min-h-[160px] flex items-center justify-center border border-dashed border-stone-800 bg-[#100D0B] px-4 py-6 text-center">
          <p className="text-xs text-stone-400 max-w-xs">{chart.emptyMessage}</p>
        </div>
      ) : showTable ? (
        <div className="overflow-x-auto max-h-56 overflow-y-auto border border-stone-800 bg-[#0F0C0A]">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-stone-800 text-stone-400 bg-[#18130F]">
                <th className="py-1.5 px-2 font-semibold">{chart.xAxisLabel}</th>
                {chart.kind === 'doughnut' ? (
                  <th className="py-1.5 px-2 font-semibold text-right">Count</th>
                ) : (
                  chart.series.map((ser) => (
                    <th key={ser.key} className="py-1.5 px-2 font-semibold text-right">
                      {ser.label} ({ser.unit})
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {chart.data.map((row, idx) => (
                <tr key={idx} className="border-b border-stone-900/90 text-stone-200">
                  <td className="py-1.5 px-2">
                    {row.label}
                    {row.note ? <span className="block text-[10px] text-stone-500">{row.note}</span> : null}
                  </td>
                  {chart.kind === 'doughnut' ? (
                    <td className="py-1.5 px-2 text-right font-mono-tabular">
                      {row.values.count ?? 0}
                    </td>
                  ) : (
                    chart.series.map((ser) => (
                      <td key={ser.key} className="py-1.5 px-2 text-right font-mono-tabular">
                        {formatChartVal(row.values[ser.key], ser.unit)}
                      </td>
                    ))
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          {chart.kind === 'doughnut' ? renderDoughnut() : renderCartesian()}
          {tooltip && (
            <div
              role="status"
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full bg-[#0D0A08]/95 border border-[#E3A857] px-2.5 py-1.5 text-[11px] shadow-xl max-w-[220px]"
              style={{
                left: `${Math.min(82, Math.max(18, tooltip.xPct))}%`,
                top: `${Math.max(18, tooltip.yPct)}%`,
              }}
            >
              <div className="font-semibold text-amber-200 truncate">{tooltip.label}</div>
              {tooltip.lines.map((line, i) => (
                <div key={i} className="font-mono-tabular text-stone-200">
                  {line}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
