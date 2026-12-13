"use client";

import { useState } from "react";
import { formatMoney, type CategorySlice, type FlowBarPoint } from "@/lib/calculations";
import type { CurrencyCode } from "@/lib/types";

interface FlowBarChartProps {
  points: FlowBarPoint[];
  currency: CurrencyCode;
  title: string;
}

export function FlowBarChart({ points, currency, title }: FlowBarChartProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const maxVal = Math.max(
    100,
    ...points.map((p) => Math.max(p.income, p.expense))
  );

  const activePoint =
    selectedIdx !== null && points[selectedIdx] ? points[selectedIdx] : null;

  const width = 360;
  const height = 156;
  const padTop = 10;
  const padBottom = 24;
  const chartH = height - padTop - padBottom;
  const step = width / Math.max(points.length, 1);
  const barW = Math.max(3, Math.min(11, step * 0.34));

  return (
    <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
            {title}
          </p>
          {activePoint ? (
            <div className="flex items-center gap-3 mt-1 text-xs tabular-nums">
              <span className="font-semibold text-[#111214]">{activePoint.key}</span>
              <span className="text-[#0D9488] font-medium">
                +{formatMoney(activePoint.income, currency, { compact: true })}
              </span>
              <span className="text-[#E11D48] font-medium">
                -{formatMoney(activePoint.expense, currency, { compact: true })}
              </span>
            </div>
          ) : (
            <p className="text-xs text-[#9CA3AF] mt-1">Tap a bar to inspect</p>
          )}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#6B7280]">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
            In
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
            Out
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-40 overflow-visible select-none"
      >
        {/* Subtle horizontal baseline */}
        <line
          x1={0}
          y1={padTop + chartH}
          x2={width}
          y2={padTop + chartH}
          stroke="#E5E5E0"
          strokeWidth={1}
        />
        <line
          x1={0}
          y1={padTop + chartH / 2}
          x2={width}
          y2={padTop + chartH / 2}
          stroke="#F3F4F6"
          strokeDasharray="3 3"
          strokeWidth={1}
        />

        {points.map((pt, idx) => {
          const cx = idx * step + step / 2;
          const incH = (pt.income / maxVal) * chartH;
          const expH = (pt.expense / maxVal) * chartH;
          const isSelected = selectedIdx === idx;
          const showLabel =
            points.length <= 12 || idx === 0 || idx === points.length - 1 || (idx + 1) % 5 === 0;

          return (
            <g
              key={pt.key}
              onClick={() => setSelectedIdx(isSelected ? null : idx)}
              className="cursor-pointer"
            >
              {/* Invisible hit target */}
              <rect
                x={idx * step}
                y={0}
                width={step}
                height={height}
                fill="transparent"
              />
              {isSelected && (
                <rect
                  x={cx - barW - 3}
                  y={padTop - 2}
                  width={barW * 2 + 7}
                  height={chartH + 4}
                  rx={4}
                  fill="#F3F4F6"
                />
              )}
              {/* Income bar */}
              <rect
                x={cx - barW - 0.5}
                y={padTop + chartH - Math.max(incH, pt.income > 0 ? 3 : 0)}
                width={barW}
                height={Math.max(incH, pt.income > 0 ? 3 : 0)}
                rx={2}
                fill="#0D9488"
                opacity={selectedIdx === null || isSelected ? 1 : 0.4}
              />
              {/* Expense bar */}
              <rect
                x={cx + 0.5}
                y={padTop + chartH - Math.max(expH, pt.expense > 0 ? 3 : 0)}
                width={barW}
                height={Math.max(expH, pt.expense > 0 ? 3 : 0)}
                rx={2}
                fill="#E11D48"
                opacity={selectedIdx === null || isSelected ? 1 : 0.4}
              />
              {showLabel && (
                <text
                  x={cx}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill={isSelected ? "#111214" : "#9CA3AF"}
                  fontWeight={isSelected ? "600" : "400"}
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface CumulativeLineChartProps {
  points: FlowBarPoint[];
  currency: CurrencyCode;
}

export function CumulativeLineChart({
  points,
  currency,
}: CumulativeLineChartProps) {
  const cumulative = points.reduce<Array<FlowBarPoint & { total: number }>>(
    (acc, p) => {
      const prev = acc.length > 0 ? acc[acc.length - 1].total : 0;
      acc.push({ ...p, total: prev + p.net });
      return acc;
    },
    []
  );

  const values = cumulative.map((c) => c.total);
  const minV = Math.min(0, ...values);
  const maxV = Math.max(1, ...values);
  const range = maxV - minV || 1;

  const width = 360;
  const height = 110;
  const padY = 12;
  const innerH = height - padY * 2;

  const coords = cumulative.map((c, i) => {
    const x =
      cumulative.length <= 1
        ? width / 2
        : (i / (cumulative.length - 1)) * width;
    const y = padY + innerH - ((c.total - minV) / range) * innerH;
    return { x, y, total: c.total };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const zeroY = padY + innerH - ((0 - minV) / range) * innerH;
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${zeroY.toFixed(
          1
        )} L ${coords[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`
      : "";

  const endTotal = cumulative[cumulative.length - 1]?.total ?? 0;
  const isPositive = endTotal >= 0;

  return (
    <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
      <div className="flex items-baseline justify-between mb-2">
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
          Cumulative Net Trajectory
        </p>
        <p
          className={`text-sm font-semibold tabular-nums ${
            isPositive ? "text-[#0D9488]" : "text-[#E11D48]"
          }`}
        >
          {formatMoney(endTotal, currency, { signed: true })}
        </p>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28 overflow-visible">
        <line
          x1={0}
          y1={zeroY}
          x2={width}
          y2={zeroY}
          stroke="#E5E5E0"
          strokeDasharray="3 3"
          strokeWidth={1}
        />
        {areaPath && (
          <path
            d={areaPath}
            fill={isPositive ? "#0D9488" : "#E11D48"}
            opacity={0.1}
          />
        )}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={isPositive ? "#0D9488" : "#E11D48"}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {coords.length > 0 && (
          <circle
            cx={coords[coords.length - 1].x}
            cy={coords[coords.length - 1].y}
            r={3.5}
            fill={isPositive ? "#0D9488" : "#E11D48"}
          />
        )}
      </svg>
    </div>
  );
}

interface CategoryDonutChartProps {
  slices: CategorySlice[];
  currency: CurrencyCode;
  total: number;
  label: string;
}

export function CategoryDonutChart({
  slices,
  currency,
  total,
  label,
}: CategoryDonutChartProps) {
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const size = 144;
  const strokeW = 18;
  const r = (size - strokeW) / 2;
  const circ = 2 * Math.PI * r;

  const segments = slices.reduce<
    Array<{ slice: CategorySlice; dash: number; offset: number }>
  >((acc, slice) => {
    const prevUsed = acc.reduce((sum, item) => sum + item.dash, 0);
    const dash = total > 0 ? (slice.amount / total) * circ : 0;
    acc.push({ slice, dash, offset: -prevUsed });
    return acc;
  }, []);

  const selected = slices.find((s) => s.category === activeCat) ?? null;

  if (slices.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-6 text-center">
        <p className="text-sm text-[#6B7280]">No {label.toLowerCase()} recorded in this period.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
      <div className="flex items-center gap-4">
        <div className="relative shrink-0 w-36 h-36 flex items-center justify-center">
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="#F3F4F6"
              strokeWidth={strokeW}
            />
            {segments.map(({ slice, dash, offset }) => {
              const dimmed = activeCat !== null && activeCat !== slice.category;
              return (
                <circle
                  key={slice.category}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={strokeW}
                  strokeDasharray={`${Math.max(dash - 1.5, 0)} ${circ}`}
                  strokeDashoffset={offset}
                  opacity={dimmed ? 0.3 : 1}
                  className="cursor-pointer transition-opacity"
                  onClick={() =>
                    setActiveCat(
                      activeCat === slice.category ? null : slice.category
                    )
                  }
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
            <span className="text-[10px] uppercase tracking-wider text-[#6B7280]">
              {selected ? selected.category : label}
            </span>
            <span className="text-sm font-semibold text-[#111214] tabular-nums mt-0.5">
              {formatMoney(selected ? selected.amount : total, currency, {
                compact: true,
              })}
            </span>
            {selected && (
              <span className="text-[11px] text-[#6B7280] tabular-nums">
                {selected.percent}%
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          {slices.slice(0, 5).map((slice) => {
            const isSelected = activeCat === slice.category;
            return (
              <button
                key={slice.category}
                type="button"
                onClick={() =>
                  setActiveCat(isSelected ? null : slice.category)
                }
                className={`w-full flex items-center justify-between text-left rounded-lg px-2 py-1 transition-colors ${
                  isSelected ? "bg-[#F6F6F3]" : "hover:bg-[#F9F9F7]"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="text-xs font-medium text-[#111214] truncate">
                    {slice.category}
                  </span>
                </span>
                <span className="text-xs text-[#6B7280] tabular-nums ml-2 shrink-0">
                  {slice.percent}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
