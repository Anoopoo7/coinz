"use client";

import { useState } from "react";
import {
  buildCategoryBreakdown,
  buildPeriodSeries,
  filterTransactionsByPeriod,
  formatMoney,
  formatPeriodLabel,
  shiftPeriodKey,
  summarizeFlow,
} from "@/lib/calculations";
import type { CurrencyCode, PeriodMode, Transaction } from "@/lib/types";
import {
  CategoryDonutChart,
  CumulativeLineChart,
  FlowBarChart,
} from "./Charts";

interface AnalyticsViewProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  period: PeriodMode;
  anchorDate: string;
  onPeriodChange: (p: PeriodMode) => void;
  onAnchorChange: (d: string) => void;
}

export function AnalyticsView({
  transactions,
  currency,
  period,
  anchorDate,
  onPeriodChange,
  onAnchorChange,
}: AnalyticsViewProps) {
  const [breakdownType, setBreakdownType] = useState<"expense" | "income">(
    "expense"
  );

  const periodTxs = filterTransactionsByPeriod(transactions, anchorDate, period);
  const summary = summarizeFlow(periodTxs);
  const series = buildPeriodSeries(transactions, anchorDate, period);
  const slices = buildCategoryBreakdown(periodTxs, breakdownType);

  const barTitle =
    period === "day"
      ? "7-Day Money Flow"
      : period === "month"
      ? "Daily Cashflow This Month"
      : "Monthly Cashflow This Year";

  return (
    <div className="space-y-4">
      {/* Period Switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EAEAE4]">
        {(["day", "month", "year"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => onPeriodChange(m)}
            className={`py-1.5 text-xs font-semibold rounded-lg capitalize transition-all ${
              period === m
                ? "bg-white text-[#111214] shadow-xs"
                : "text-[#6B7280]"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Date Navigator */}
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={() => onAnchorChange(shiftPeriodKey(anchorDate, period, -1))}
          className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214]"
          aria-label="Previous period"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        <span className="text-sm font-semibold text-[#111214]">
          {formatPeriodLabel(anchorDate, period)}
        </span>

        <button
          type="button"
          onClick={() => onAnchorChange(shiftPeriodKey(anchorDate, period, 1))}
          className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214]"
          aria-label="Next period"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      <FlowBarChart points={series} currency={currency} title={barTitle} />

      <CumulativeLineChart points={series} currency={currency} />

      {/* Category Breakdown */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
            Category Split
          </p>
          <div className="flex gap-1 p-0.5 rounded-lg bg-[#EAEAE4]">
            <button
              type="button"
              onClick={() => setBreakdownType("expense")}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md ${
                breakdownType === "expense"
                  ? "bg-white text-[#111214]"
                  : "text-[#6B7280]"
              }`}
            >
              Expenses
            </button>
            <button
              type="button"
              onClick={() => setBreakdownType("income")}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md ${
                breakdownType === "income"
                  ? "bg-white text-[#111214]"
                  : "text-[#6B7280]"
              }`}
            >
              Income
            </button>
          </div>
        </div>

        <CategoryDonutChart
          slices={slices}
          currency={currency}
          total={breakdownType === "expense" ? summary.expense : summary.income}
          label={breakdownType === "expense" ? "Spent" : "Earned"}
        />

        {slices.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] divide-y divide-[#F1F1EC]">
            {slices.map((s) => (
              <div
                key={s.category}
                className="px-4 py-2.5 flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-[#111214]">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.category}
                </span>
                <span className="tabular-nums font-semibold text-[#111214]">
                  {formatMoney(s.amount, currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
