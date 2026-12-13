"use client";

import { useState } from "react";
import { formatMoney, getTodayKey } from "@/lib/calculations";
import {
  FIXED_EXPENSE_CATEGORIES,
  type BankAccount,
  type CurrencyCode,
  type FixedExpense,
} from "@/lib/types";
import { SelectSheet } from "./SelectSheet";

interface FixedExpensesViewProps {
  fixedExpenses: FixedExpense[];
  accounts: BankAccount[];
  currency: CurrencyCode;
  onBack: () => void;
  onAdd: (item: Omit<FixedExpense, "id" | "createdAt">) => void;
  onUpdate: (id: string, item: Omit<FixedExpense, "id" | "createdAt">) => void;
  onDelete: (id: string) => void;
  onPayMonth: (item: FixedExpense) => void;
}

export function FixedExpensesView({
  fixedExpenses,
  accounts,
  currency,
  onBack,
  onAdd,
  onUpdate,
  onDelete,
  onPayMonth,
}: FixedExpensesViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Home Loan");
  const [amount, setAmount] = useState("");
  const [debitDay, setDebitDay] = useState("5");
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id ?? "");

  const currentMonthKey = getTodayKey().slice(0, 7);
  const accountMap = new Map(accounts.map((a) => [a.id, a.name]));

  const sorted = fixedExpenses
    .slice()
    .sort((a, b) => a.debitDay - b.debitDay);

  const totalMonthly = sorted
    .filter((f) => f.active)
    .reduce((s, f) => s + f.amount, 0);

  const paidThisMonth = sorted
    .filter((f) => f.active && f.lastPaidMonth === currentMonthKey)
    .reduce((s, f) => s + f.amount, 0);

  const paidPercent =
    totalMonthly > 0
      ? Math.min(100, Math.round((paidThisMonth / totalMonthly) * 100))
      : 0;

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setCategory("Home Loan");
    setAmount("");
    setDebitDay("5");
    setAccountId(accounts[0]?.id ?? "");
    setShowForm(false);
  }

  function startEdit(item: FixedExpense) {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setAmount(String(item.amount));
    setDebitDay(String(item.debitDay));
    setAccountId(item.accountId ?? "");
    setShowForm(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!title.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    const existing = editingId
      ? fixedExpenses.find((f) => f.id === editingId)
      : undefined;

    const payload: Omit<FixedExpense, "id" | "createdAt"> = {
      title: title.trim(),
      category,
      amount: numeric,
      debitDay: Math.min(31, Math.max(1, parseInt(debitDay, 10) || 1)),
      accountId: accountId || undefined,
      active: existing ? existing.active : true,
      lastPaidMonth: existing?.lastPaidMonth,
      lastPaidDate: existing?.lastPaidDate,
    };

    if (editingId) {
      onUpdate(editingId, payload);
    } else {
      onAdd(payload);
    }
    resetForm();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214]"
            aria-label="Back to Profile"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <div>
            <h2 className="text-base font-semibold text-[#111214]">
              Fixed Expenses
            </h2>
            <p className="text-xs text-[#6B7280]">
              Loans, Chitti, SIP &amp; monthly debits
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
          className="px-3.5 py-2 rounded-full bg-[#111214] text-white text-xs font-semibold shrink-0"
        >
          {showForm ? "Close" : "+ Add"}
        </button>
      </div>

      {/* Monthly Commitment Summary */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-2.5">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
              Monthly Commitment
            </p>
            <p className="text-xl font-semibold text-[#111214] tabular-nums mt-0.5">
              {formatMoney(totalMonthly, currency)}
              <span className="text-xs font-normal text-[#6B7280]">/mo</span>
            </p>
          </div>
          <span className="text-xs font-semibold text-[#0D9488] tabular-nums">
            {formatMoney(paidThisMonth, currency)} paid ({paidPercent}%)
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#F1F1EC] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0D9488] transition-all"
            style={{ width: `${paidPercent}%` }}
          />
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border-2 border-[#111214] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#111214]">
              {editingId ? "Edit Fixed Expense" : "Add Fixed Expense"}
            </span>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#6B7280]"
            >
              Cancel
            </button>
          </div>

          <input
            type="text"
            required
            placeholder="Title (e.g. Home Loan, Nifty SIP, Chitti)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm outline-none focus:border-[#111214]"
          />

          <SelectSheet
            value={category}
            onChange={setCategory}
            title="Fixed Expense Category"
            options={FIXED_EXPENSE_CATEGORIES.map((c) => ({
              value: c,
              label: c,
            }))}
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              inputMode="decimal"
              step="any"
              required
              min="1"
              placeholder="Monthly amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#111214]"
            />
            <input
              type="number"
              min="1"
              max="31"
              required
              placeholder="Debit day (1-31)"
              value={debitDay}
              onChange={(e) => setDebitDay(e.target.value)}
              className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#111214]"
            />
          </div>

          {accounts.length > 0 && (
            <SelectSheet
              value={accountId}
              onChange={setAccountId}
              title="Debit From Account"
              placeholder="Cash / Unassigned"
              options={[
                { value: "", label: "Cash / Unassigned" },
                ...accounts.map((a) => ({
                  value: a.id,
                  label: a.name,
                  subLabel: a.last4 ? `•••• ${a.last4}` : undefined,
                })),
              ]}
            />
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
          >
            {editingId ? "Save Changes" : "Save Fixed Expense"}
          </button>
        </form>
      )}

      {sorted.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center">
          <p className="text-sm font-medium text-[#111214]">
            No fixed expenses yet
          </p>
          <p className="text-xs text-[#6B7280] mt-1">
            Add your home loan, car loan, chitti, or SIP to track monthly
            salary debits.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((item) => {
            const isPaidThisMonth = item.lastPaidMonth === currentMonthKey;
            const accName = item.accountId
              ? accountMap.get(item.accountId)
              : undefined;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm font-semibold text-[#111214]">
                        {item.title}
                      </h3>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563]">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                      Day {item.debitDay} every month
                      {accName ? ` · ${accName}` : ""}
                    </p>
                  </div>

                  <p className="text-sm font-semibold text-[#111214] tabular-nums shrink-0">
                    {formatMoney(item.amount, currency)}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#F1F1EC] text-xs">
                  {isPaidThisMonth ? (
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#0D9488] tabular-nums">
                      Paid {item.lastPaidDate ? `(${item.lastPaidDate})` : ""}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPayMonth(item)}
                      className="px-3 py-1.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
                    >
                      Mark Paid
                    </button>
                  )}

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="text-[#4B5563] font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="text-[#E11D48]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
