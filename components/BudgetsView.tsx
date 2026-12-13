"use client";

import { useState } from "react";
import {
  computeBudgetStatuses,
  formatMoney,
  formatPeriodLabel,
  shiftPeriodKey,
} from "@/lib/calculations";
import {
  EXPENSE_CATEGORIES,
  type Budget,
  type CurrencyCode,
  type Transaction,
} from "@/lib/types";

interface BudgetsViewProps {
  budgets: Budget[];
  transactions: Transaction[];
  currency: CurrencyCode;
  anchorDate: string;
  onAnchorChange: (d: string) => void;
  onUpsertBudget: (category: string, limit: number) => void;
  onDeleteBudget: (id: string) => void;
}

export function BudgetsView({
  budgets,
  transactions,
  currency,
  anchorDate,
  onAnchorChange,
  onUpsertBudget,
  onDeleteBudget,
}: BudgetsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState<string>("Overall Monthly");
  const [limit, setLimit] = useState("");

  const monthKey = anchorDate.slice(0, 7);
  const statuses = computeBudgetStatuses(budgets, transactions, monthKey);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numeric = parseFloat(limit);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    onUpsertBudget(category, numeric);
    setLimit("");
    setShowForm(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#111214]">Budgets</h2>
          <p className="text-xs text-[#6B7280]">Monthly spending guardrails</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="px-3.5 py-2 rounded-full bg-[#111214] text-white text-xs font-semibold"
        >
          {showForm ? "Close" : "+ Set Limit"}
        </button>
      </div>

      {/* Month Navigator */}
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={() => onAnchorChange(shiftPeriodKey(anchorDate, "month", -1))}
          className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214]"
          aria-label="Previous month"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <span className="text-sm font-semibold text-[#111214]">
          {formatPeriodLabel(anchorDate, "month")}
        </span>
        <button
          type="button"
          onClick={() => onAnchorChange(shiftPeriodKey(anchorDate, "month", 1))}
          className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214]"
          aria-label="Next month"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3"
        >
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
          >
            <option value="Overall Monthly">Overall Monthly</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            inputMode="decimal"
            min="1"
            required
            placeholder="Monthly limit amount"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#111214]"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
          >
            Save Budget
          </button>
        </form>
      )}

      {statuses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center">
          <p className="text-sm font-medium text-[#111214]">No budgets set</p>
          <p className="text-xs text-[#6B7280] mt-1">
            Add an Overall Monthly or category limit to track burn rate.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {statuses.map(({ budget, spent, remaining, percent, overBudget }) => (
            <div
              key={budget.id}
              className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#111214]">
                  {budget.category}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteBudget(budget.id)}
                  className="text-[11px] text-[#9CA3AF] hover:text-[#E11D48]"
                >
                  Remove
                </button>
              </div>

              <div className="flex items-baseline justify-between text-xs tabular-nums">
                <span className="text-[#4B5563]">
                  <strong className="text-[#111214]">
                    {formatMoney(spent, currency)}
                  </strong>{" "}
                  of {formatMoney(budget.monthlyLimit, currency)}
                </span>
                <span
                  className={`font-semibold ${
                    overBudget ? "text-[#E11D48]" : "text-[#0D9488]"
                  }`}
                >
                  {overBudget
                    ? `${formatMoney(Math.abs(remaining), currency)} over`
                    : `${formatMoney(remaining, currency)} left`}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-[#F1F1EC] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    overBudget
                      ? "bg-[#E11D48]"
                      : percent > 80
                      ? "bg-[#D97706]"
                      : "bg-[#0D9488]"
                  }`}
                  style={{ width: `${Math.min(100, percent)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
