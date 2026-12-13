"use client";

import { useState } from "react";
import { getTodayKey } from "@/lib/calculations";
import {
  CURRENCY_CONFIG,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type CreditCard,
  type CurrencyCode,
  type Transaction,
  type TransactionType,
  type Trip,
} from "@/lib/types";

interface QuickAddSheetProps {
  open: boolean;
  onClose: () => void;
  onAdd: (tx: Omit<Transaction, "id" | "createdAt">) => void;
  currency: CurrencyCode;
  trips: Trip[];
  cards: CreditCard[];
  defaultTripId?: string;
  defaultCardId?: string;
}

export function QuickAddSheet({
  open,
  onClose,
  onAdd,
  currency,
  trips,
  cards,
  defaultTripId,
  defaultCardId,
}: QuickAddSheetProps) {
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(
    defaultTripId ? "Travel" : "Food & Dining"
  );
  const [date, setDate] = useState(() => getTodayKey());
  const [tripId, setTripId] = useState<string>(defaultTripId ?? "");
  const [cardId, setCardId] = useState<string>(defaultCardId ?? "");
  const [note, setNote] = useState("");

  if (!open) return null;

  const categories =
    type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const activeTrips = trips.filter((t) => t.status === "active");
  const symbol = CURRENCY_CONFIG[currency]?.symbol ?? "₹";

  function handleTypeSwitch(next: TransactionType) {
    setType(next);
    setCategory(next === "income" ? "Salary" : "Food & Dining");
    if (next === "income") {
      setTripId("");
      setCardId("");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    onAdd({
      type,
      amount: numeric,
      title: title.trim() || category,
      category,
      date: date || getTodayKey(),
      tripId: type === "expense" && tripId ? tripId : undefined,
      cardId: type === "expense" && cardId ? cardId : undefined,
      note: note.trim() || undefined,
    });

    setAmount("");
    setTitle("");
    setNote("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px]">
      <div
        className="w-full max-w-[430px] bg-white rounded-t-3xl p-5 pb-safe shadow-2xl max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[#E5E5E0] rounded-full mx-auto mb-4" />

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-[#111214]">
            Log Money Flow
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[#6B7280] px-2.5 py-1 rounded-full bg-[#F6F6F3]"
          >
            Cancel
          </button>
        </div>

        {/* Income / Expense Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F6F6F3] mb-4">
          <button
            type="button"
            onClick={() => handleTypeSwitch("expense")}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              type === "expense"
                ? "bg-white text-[#E11D48] shadow-xs"
                : "text-[#6B7280]"
            }`}
          >
            Expense / Usage
          </button>
          <button
            type="button"
            onClick={() => handleTypeSwitch("income")}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              type === "income"
                ? "bg-white text-[#0D9488] shadow-xs"
                : "text-[#6B7280]"
            }`}
          >
            Income / Salary
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount */}
          <div className="bg-[#F6F6F3] rounded-2xl px-4 py-3 flex items-center gap-2">
            <span className="text-2xl font-semibold text-[#6B7280]">
              {symbol}
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              required
              autoFocus
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-transparent text-3xl font-semibold text-[#111214] tabular-nums outline-none placeholder:text-[#D1D5DB]"
            />
          </div>

          {/* Title & Date */}
          <div className="grid grid-cols-5 gap-2.5">
            <input
              type="text"
              placeholder={
                type === "income"
                  ? "e.g. Monthly Salary"
                  : "e.g. Coffee, Uber"
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="col-span-3 rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="col-span-2 rounded-xl border border-[#E5E5E0] px-2.5 py-2.5 text-xs tabular-nums outline-none focus:border-[#111214]"
            />
          </div>

          {/* Category Chips */}
          <div>
            <p className="text-[11px] font-medium text-[#6B7280] uppercase tracking-wider mb-2">
              Category
            </p>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#111214] text-white"
                        : "bg-[#F6F6F3] text-[#4B5563]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Credit Card */}
          {type === "expense" && cards.length > 0 && (
            <div>
              <p className="text-[11px] font-medium text-[#6B7280] uppercase tracking-wider mb-1.5">
                Paid Via
              </p>
              <select
                value={cardId}
                onChange={(e) => setCardId(e.target.value)}
                className="w-full rounded-xl border border-[#E5E5E0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
              >
                <option value="">Bank / Cash / UPI</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.last4 ? ` •••• ${c.last4}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Optional Trip Tag */}
          {type === "expense" && activeTrips.length > 0 && (
            <div>
              <p className="text-[11px] font-medium text-[#6B7280] uppercase tracking-wider mb-1.5">
                Link to Trip (Optional)
              </p>
              <select
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                className="w-full rounded-xl border border-[#E5E5E0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
              >
                <option value="">Not a trip expense</option>
                {activeTrips.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Note */}
          <input
            type="text"
            placeholder="Optional note..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
          />

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-[#111214] text-white text-sm font-semibold active:scale-[0.99] transition-transform"
          >
            Save {type === "income" ? "Income" : "Expense"}
          </button>
        </form>
      </div>
    </div>
  );
}
