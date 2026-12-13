"use client";

import { useState } from "react";
import {
  computeAccountStats,
  filterTransactionsByPeriod,
  formatMoney,
  formatPeriodLabel,
  getTodayKey,
  shiftPeriodKey,
  summarizeFlow,
} from "@/lib/calculations";
import type {
  BankAccount,
  CreditCard,
  CurrencyCode,
  PeriodMode,
  Transaction,
} from "@/lib/types";

type FlowViewMode = "day" | "month" | "calendar";

interface FlowViewProps {
  transactions: Transaction[];
  accounts: BankAccount[];
  cards: CreditCard[];
  currency: CurrencyCode;
  period: PeriodMode;
  anchorDate: string;
  onPeriodChange: (p: PeriodMode) => void;
  onAnchorChange: (d: string) => void;
  onDeleteTx: (id: string) => void;
}

export function FlowView({
  transactions,
  accounts,
  cards,
  currency,
  period,
  anchorDate,
  onPeriodChange,
  onAnchorChange,
  onDeleteTx,
}: FlowViewProps) {
  const [flowMode, setFlowMode] = useState<FlowViewMode>(
    period === "day" ? "day" : "month"
  );
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const effectivePeriod: PeriodMode = flowMode === "day" ? "day" : "month";
  const periodTxs = filterTransactionsByPeriod(
    transactions,
    anchorDate,
    flowMode === "calendar" ? "day" : effectivePeriod
  );
  const monthTxs = filterTransactionsByPeriod(transactions, anchorDate, "month");
  const summary = summarizeFlow(flowMode === "calendar" ? monthTxs : periodTxs);
  const selectedDaySummary = summarizeFlow(periodTxs);

  const visibleTxs = periodTxs.filter((tx) => {
    if (filter === "income") return tx.type === "income";
    if (filter === "expense") return tx.type === "expense";
    return true;
  });

  const cardMap = new Map(cards.map((c) => [c.id, c.name]));
  const accountMap = new Map(accounts.map((a) => [a.id, a.name]));
  const { accountStats } = computeAccountStats(accounts, transactions);

  // Calendar grid computation
  const [calYear, calMonth] = anchorDate.split("-").map(Number);
  const firstDayOfWeek = new Date(calYear, (calMonth || 1) - 1, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth || 1, 0).getDate();
  const monthPrefix = anchorDate.slice(0, 7);
  const todayKey = getTodayKey();

  const dayMap = new Map<string, { income: number; expense: number }>();
  for (const tx of monthTxs) {
    const entry = dayMap.get(tx.date) ?? { income: 0, expense: 0 };
    if (tx.type === "income") entry.income += tx.amount;
    else entry.expense += tx.amount;
    dayMap.set(tx.date, entry);
  }

  function handleModeSwitch(mode: FlowViewMode) {
    setFlowMode(mode);
    if (mode === "day" || mode === "month") {
      onPeriodChange(mode);
    } else {
      onPeriodChange("month");
    }
  }

  return (
    <div className="space-y-4">
      {/* Period Switcher: Day | Month | Calendar */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EAEAE4]">
        {(["day", "month", "calendar"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => handleModeSwitch(m)}
            className={`py-1.5 text-xs font-semibold rounded-lg capitalize transition-all ${
              flowMode === m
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
          onClick={() =>
            onAnchorChange(shiftPeriodKey(anchorDate, effectivePeriod, -1))
          }
          className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214] active:scale-95"
          aria-label="Previous period"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        <span className="text-sm font-semibold text-[#111214]">
          {formatPeriodLabel(anchorDate, effectivePeriod)}
        </span>

        <button
          type="button"
          onClick={() =>
            onAnchorChange(shiftPeriodKey(anchorDate, effectivePeriod, 1))
          }
          className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214] active:scale-95"
          aria-label="Next period"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      {/* Editorial Net Flow Card */}
      <div className="bg-white rounded-3xl border border-[#E5E5E0] p-5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
            Net {flowMode === "day" ? "Daily" : "Monthly"} Flow
          </span>
          {summary.income > 0 && (
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                summary.savingsRate >= 0
                  ? "bg-[#ECFDF5] text-[#0D9488]"
                  : "bg-[#FFF1F2] text-[#E11D48]"
              }`}
            >
              {summary.savingsRate}% saved
            </span>
          )}
        </div>

        <p
          className={`text-3xl font-semibold tracking-tight tabular-nums mt-1.5 ${
            summary.net >= 0 ? "text-[#111214]" : "text-[#E11D48]"
          }`}
        >
          {formatMoney(summary.net, currency, { signed: summary.net < 0 })}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-[#F1F1EC]">
          <div>
            <p className="text-[11px] text-[#6B7280] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
              Money In
            </p>
            <p className="text-base font-semibold text-[#0D9488] tabular-nums mt-0.5">
              +{formatMoney(summary.income, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#6B7280] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
              Money Out
            </p>
            <p className="text-base font-semibold text-[#111214] tabular-nums mt-0.5">
              -{formatMoney(summary.expense, currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Bank Accounts Strip */}
      {accountStats.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {accountStats.map(({ account, balance }) => (
            <div
              key={account.id}
              className="bg-white rounded-2xl border border-[#E5E5E0] px-3.5 py-2.5 shrink-0 min-w-[132px]"
            >
              <p className="text-[11px] text-[#6B7280] truncate">
                {account.name}
              </p>
              <p className="text-sm font-semibold text-[#111214] tabular-nums mt-0.5">
                {formatMoney(balance, currency)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Calendar Grid (when in Calendar mode) */}
      {flowMode === "calendar" && (
        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-3.5 space-y-2.5">
          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-[#9CA3AF] uppercase">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-11" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateKey = `${monthPrefix}-${String(dayNum).padStart(2, "0")}`;
              const stats = dayMap.get(dateKey);
              const isSelected = anchorDate === dateKey;
              const isToday = todayKey === dateKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => onAnchorChange(dateKey)}
                  className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    isSelected
                      ? "bg-[#111214] text-white"
                      : isToday
                      ? "bg-[#F6F6F3] text-[#111214] ring-1 ring-[#111214]/30"
                      : "hover:bg-[#F9F9F7] text-[#111214]"
                  }`}
                >
                  <span className="text-xs font-medium tabular-nums">
                    {dayNum}
                  </span>
                  <div className="flex items-center gap-0.5 h-1.5">
                    {stats && stats.income > 0 && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-[#34D399]" : "bg-[#0D9488]"
                        }`}
                      />
                    )}
                    {stats && stats.expense > 0 && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-[#FB7185]" : "bg-[#E11D48]"
                        }`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#F1F1EC] flex items-center justify-between text-xs tabular-nums">
            <span className="font-semibold text-[#111214]">
              {formatPeriodLabel(anchorDate, "day")}
            </span>
            <div className="flex items-center gap-3">
              <span className="text-[#0D9488] font-medium">
                +{formatMoney(selectedDaySummary.income, currency, { compact: true })}
              </span>
              <span className="text-[#E11D48] font-medium">
                -{formatMoney(selectedDaySummary.expense, currency, { compact: true })}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: "all", label: `All (${periodTxs.length})` },
            { id: "income", label: "Income" },
            { id: "expense", label: "Expenses" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              filter === item.id
                ? "bg-[#111214] text-white"
                : "bg-white border border-[#E5E5E0] text-[#4B5563]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Transactions List */}
      <div className="space-y-2">
        {visibleTxs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center">
            <p className="text-sm font-medium text-[#111214]">No entries yet</p>
            <p className="text-xs text-[#6B7280] mt-1">
              Tap + below to add salary, income, or spending.
            </p>
          </div>
        ) : (
          visibleTxs.map((tx) => {
            const cardName = tx.cardId ? cardMap.get(tx.cardId) : undefined;
            const accountName = tx.accountId
              ? accountMap.get(tx.accountId)
              : undefined;
            const isConfirm = confirmId === tx.id;

            return (
              <div
                key={tx.id}
                className="bg-white rounded-2xl border border-[#E5E5E0] px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-sm font-medium text-[#111214] truncate">
                      {tx.title}
                    </p>
                    {accountName && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#0D9488] shrink-0">
                        {accountName}
                      </span>
                    )}
                    {cardName && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#374151] shrink-0">
                        {cardName}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6B7280] mt-0.5 truncate">
                    {tx.category} · {tx.date}
                    {tx.note ? ` · ${tx.note}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-sm font-semibold tabular-nums ${
                      tx.type === "income" ? "text-[#0D9488]" : "text-[#111214]"
                    }`}
                  >
                    {tx.type === "income" ? "+" : "-"}
                    {formatMoney(tx.amount, currency)}
                  </span>

                  {isConfirm ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteTx(tx.id);
                        setConfirmId(null);
                      }}
                      className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-[#E11D48] text-white"
                    >
                      Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(tx.id)}
                      className="text-[#9CA3AF] hover:text-[#E11D48] p-1"
                      aria-label="Delete entry"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18" />
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
