"use client";

import { useState } from "react";
import {
  computeCardStats,
  computeEmiStats,
  formatMoney,
  getTodayKey,
} from "@/lib/calculations";
import type {
  CreditCard,
  CurrencyCode,
  EmiPlan,
  Transaction,
} from "@/lib/types";

interface CardsViewProps {
  cards: CreditCard[];
  emis: EmiPlan[];
  transactions: Transaction[];
  currency: CurrencyCode;
  onAddCard: (card: Omit<CreditCard, "id" | "createdAt">) => void;
  onUpdateCard: (id: string, card: Omit<CreditCard, "id" | "createdAt">) => void;
  onDeleteCard: (id: string) => void;
  onPayCardBill: (card: CreditCard, amount: number) => void;
  onLogCardSpend: (cardId: string) => void;
  onAddEmi: (emi: Omit<EmiPlan, "id" | "createdAt">) => void;
  onPayNextEmi: (emi: EmiPlan) => void;
  onDeleteEmi: (id: string) => void;
}

export function CardsView({
  cards,
  emis,
  transactions,
  currency,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
  onPayCardBill,
  onLogCardSpend,
  onAddEmi,
  onPayNextEmi,
  onDeleteEmi,
}: CardsViewProps) {
  const [section, setSection] = useState<"cards" | "emis">("cards");

  // Card form state
  const [showCardForm, setShowCardForm] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardName, setCardName] = useState("");
  const [last4, setLast4] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const [initialUsed, setInitialUsed] = useState("");
  const [billingDay, setBillingDay] = useState("15");
  const [dueDay, setDueDay] = useState("5");
  const [payingCardId, setPayingCardId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  // EMI form state
  const [showEmiForm, setShowEmiForm] = useState(false);
  const [emiTitle, setEmiTitle] = useState("");
  const [emiTotal, setEmiTotal] = useState("");
  const [emiMonthly, setEmiMonthly] = useState("");
  const [emiMonths, setEmiMonths] = useState("12");
  const [emiPaidMonths, setEmiPaidMonths] = useState("0");
  const [emiCardId, setEmiCardId] = useState("");

  const cardStats = computeCardStats(cards, transactions);
  const emiStats = computeEmiStats(emis);

  const totalLimit = cardStats.reduce((s, c) => s + c.card.creditLimit, 0);
  const totalUsed = cardStats.reduce((s, c) => s + c.used, 0);
  const totalUtil = totalLimit > 0 ? Math.round((totalUsed / totalLimit) * 100) : 0;

  const activeMonthlyEmi = emiStats
    .filter((e) => !e.isCompleted)
    .reduce((s, e) => s + e.emi.monthlyAmount, 0);
  const totalEmiRemaining = emiStats.reduce((s, e) => s + e.remainingAmount, 0);

  const cardNameMap = new Map(cards.map((c) => [c.id, c.name]));

  function resetCardForm() {
    setEditingCardId(null);
    setCardName("");
    setLast4("");
    setCreditLimit("");
    setInitialUsed("");
    setBillingDay("15");
    setDueDay("5");
    setShowCardForm(false);
  }

  function startEditCard(card: CreditCard) {
    setEditingCardId(card.id);
    setCardName(card.name);
    setLast4(card.last4 ?? "");
    setCreditLimit(String(card.creditLimit));
    setInitialUsed(card.initialUsed ? String(card.initialUsed) : "");
    setBillingDay(String(card.billingDay));
    setDueDay(String(card.dueDay));
    setShowCardForm(true);
  }

  function handleCreateCard(e: React.FormEvent) {
    e.preventDefault();
    const limitNum = parseFloat(creditLimit);
    if (!cardName.trim() || !Number.isFinite(limitNum) || limitNum <= 0) return;
    const payload = {
      name: cardName.trim(),
      last4: last4.trim().slice(0, 4) || undefined,
      creditLimit: limitNum,
      initialUsed: parseFloat(initialUsed) || 0,
      billingDay: Math.min(31, Math.max(1, parseInt(billingDay, 10) || 15)),
      dueDay: Math.min(31, Math.max(1, parseInt(dueDay, 10) || 5)),
    };
    if (editingCardId) {
      onUpdateCard(editingCardId, payload);
    } else {
      onAddCard(payload);
    }
    resetCardForm();
  }

  function handleCreateEmi(e: React.FormEvent) {
    e.preventDefault();
    const monthsNum = parseInt(emiMonths, 10);
    const monthlyNum = parseFloat(emiMonthly);
    const totalNum = parseFloat(emiTotal) || monthlyNum * monthsNum;
    const paidNum = Math.min(monthsNum, Math.max(0, parseInt(emiPaidMonths, 10) || 0));

    if (
      !emiTitle.trim() ||
      !Number.isFinite(monthlyNum) ||
      monthlyNum <= 0 ||
      !Number.isFinite(monthsNum) ||
      monthsNum <= 0
    ) {
      return;
    }

    onAddEmi({
      title: emiTitle.trim(),
      cardId: emiCardId || undefined,
      totalAmount: totalNum,
      monthlyAmount: monthlyNum,
      totalMonths: monthsNum,
      paidMonths: paidNum,
      startDate: getTodayKey(),
    });
    setEmiTitle("");
    setEmiTotal("");
    setEmiMonthly("");
    setEmiMonths("12");
    setEmiPaidMonths("0");
    setEmiCardId("");
    setShowEmiForm(false);
  }

  return (
    <div className="space-y-4">
      {/* Sub-navigation: Credit Cards | EMI Plans */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EAEAE4]">
        <button
          type="button"
          onClick={() => setSection("cards")}
          className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
            section === "cards"
              ? "bg-white text-[#111214] shadow-xs"
              : "text-[#6B7280]"
          }`}
        >
          Credit Cards ({cards.length})
        </button>
        <button
          type="button"
          onClick={() => setSection("emis")}
          className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
            section === "emis"
              ? "bg-white text-[#111214] shadow-xs"
              : "text-[#6B7280]"
          }`}
        >
          EMI Plans ({emis.length})
        </button>
      </div>

      {section === "cards" ? (
        <div className="space-y-4">
          {/* Summary */}
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
                Total Credit Used
              </p>
              <p className="text-xl font-semibold text-[#111214] tabular-nums mt-0.5">
                {formatMoney(totalUsed, currency)}
              </p>
              <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                Limit {formatMoney(totalLimit, currency)} · {totalUtil}% used
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (showCardForm) resetCardForm();
                else setShowCardForm(true);
              }}
              className="px-3.5 py-2 rounded-full bg-[#111214] text-white text-xs font-semibold shrink-0"
            >
              {showCardForm ? "Close" : "+ Add Card"}
            </button>
          </div>

          {showCardForm && (
            <form
              onSubmit={handleCreateCard}
              className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3"
            >
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Card name"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="col-span-2 rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
                />
                <input
                  type="text"
                  maxLength={4}
                  inputMode="numeric"
                  placeholder="Last 4"
                  value={last4}
                  onChange={(e) => setLast4(e.target.value)}
                  className="rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#111214]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  required
                  min="1"
                  placeholder="Credit limit"
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                  className="rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#111214]"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  placeholder="Current used (opt)"
                  value={initialUsed}
                  onChange={(e) => setInitialUsed(e.target.value)}
                  className="rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#111214]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-[#6B7280] flex flex-col gap-1">
                  Bill Day
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={billingDay}
                    onChange={(e) => setBillingDay(e.target.value)}
                    className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm text-[#111214] tabular-nums outline-none"
                  />
                </label>
                <label className="text-xs text-[#6B7280] flex flex-col gap-1">
                  Due Day
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm text-[#111214] tabular-nums outline-none"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
              >
                {editingCardId ? "Update Card" : "Save Card"}
              </button>
            </form>
          )}

          {cardStats.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center">
              <p className="text-sm font-medium text-[#111214]">No credit cards yet</p>
              <p className="text-xs text-[#6B7280] mt-1">
                Add a card to track utilization, billing dates, and payments.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {cardStats.map(
                ({ card, used, available, utilizationPercent, transactions: cardTxs }) => {
                  const isPaying = payingCardId === card.id;
                  const isExpanded = expandedCardId === card.id;
                  const highUtil = utilizationPercent >= 75;

                  return (
                    <div
                      key={card.id}
                      className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-[#111214]">
                              {card.name}
                            </h3>
                            {card.last4 && (
                              <span className="text-[11px] font-mono text-[#6B7280]">
                                •••• {card.last4}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6B7280] mt-0.5">
                            Bill day {card.billingDay} · Due day {card.dueDay}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLogCardSpend(card.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#F6F6F3] text-[#111214] text-xs font-semibold"
                          >
                            + Spend
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPayingCardId(isPaying ? null : card.id);
                              setPayAmount(used > 0 ? String(used) : "");
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
                          >
                            Pay
                          </button>
                        </div>
                      </div>

                      {/* Utilization Bar */}
                      <div>
                        <div className="flex items-baseline justify-between text-xs mb-1.5 tabular-nums">
                          <span className="font-semibold text-[#111214]">
                            {formatMoney(used, currency)} used
                          </span>
                          <span className="text-[#6B7280]">
                            {formatMoney(Math.max(0, available), currency)} avail
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#F1F1EC] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              highUtil
                                ? "bg-[#E11D48]"
                                : utilizationPercent > 40
                                ? "bg-[#D97706]"
                                : "bg-[#111214]"
                            }`}
                            style={{ width: `${Math.min(100, utilizationPercent)}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#6B7280] tabular-nums">
                          <span>Limit: {formatMoney(card.creditLimit, currency)}</span>
                          <span>{utilizationPercent}% utilization</span>
                        </div>
                      </div>

                      {isPaying && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const num = parseFloat(payAmount);
                            if (!Number.isFinite(num) || num <= 0) return;
                            onPayCardBill(card, num);
                            setPayingCardId(null);
                            setPayAmount("");
                          }}
                          className="flex items-center gap-2 pt-2 border-t border-[#F1F1EC]"
                        >
                          <input
                            type="number"
                            inputMode="decimal"
                            min="1"
                            required
                            placeholder="Payment amount"
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value)}
                            className="flex-1 rounded-xl border border-[#E5E5E0] px-3 py-2 text-xs tabular-nums outline-none focus:border-[#111214]"
                          />
                          <button
                            type="submit"
                            className="px-3 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold"
                          >
                            Record Pay
                          </button>
                        </form>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-[#F1F1EC] text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCardId(isExpanded ? null : card.id)
                          }
                          className="font-medium text-[#111214]"
                        >
                          {isExpanded ? "Hide" : "View"} activity ({cardTxs.length})
                        </button>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEditCard(card)}
                            className="text-[#4B5563] font-medium"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCard(card.id)}
                            className="text-[#E11D48]"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-1 space-y-1.5">
                          {cardTxs.length === 0 ? (
                            <p className="text-xs text-[#9CA3AF]">
                              No transactions tagged to this card yet.
                            </p>
                          ) : (
                            cardTxs.slice(0, 8).map((tx) => (
                              <div
                                key={tx.id}
                                className="flex items-center justify-between text-xs py-1 border-b border-[#F6F6F3] last:border-0"
                              >
                                <span className="text-[#4B5563] truncate pr-2">
                                  {tx.title}{" "}
                                  <span className="text-[#9CA3AF]">· {tx.date}</span>
                                </span>
                                <span
                                  className={`font-semibold tabular-nums shrink-0 ${
                                    tx.isCardPayment
                                      ? "text-[#0D9488]"
                                      : "text-[#111214]"
                                  }`}
                                >
                                  {tx.isCardPayment ? "-" : "+"}
                                  {formatMoney(tx.amount, currency)}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* EMI Summary */}
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
                Monthly EMI Commitment
              </p>
              <p className="text-xl font-semibold text-[#111214] tabular-nums mt-0.5">
                {formatMoney(activeMonthlyEmi, currency)}
                <span className="text-xs font-normal text-[#6B7280]">/mo</span>
              </p>
              <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                Remaining total: {formatMoney(totalEmiRemaining, currency)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEmiForm(!showEmiForm)}
              className="px-3.5 py-2 rounded-full bg-[#111214] text-white text-xs font-semibold shrink-0"
            >
              {showEmiForm ? "Close" : "+ Add EMI"}
            </button>
          </div>

          {showEmiForm && (
            <form
              onSubmit={handleCreateEmi}
              className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3"
            >
              <input
                type="text"
                required
                placeholder="EMI title (e.g. iPhone, Bike Loan)"
                value={emiTitle}
                onChange={(e) => setEmiTitle(e.target.value)}
                className="w-full rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  required
                  min="1"
                  placeholder="Monthly EMI"
                  value={emiMonthly}
                  onChange={(e) => setEmiMonthly(e.target.value)}
                  className="rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#111214]"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min="1"
                  placeholder="Total amount (opt)"
                  value={emiTotal}
                  onChange={(e) => setEmiTotal(e.target.value)}
                  className="rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#111214]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-[#6B7280] flex flex-col gap-1">
                  Total Months
                  <input
                    type="number"
                    min="1"
                    required
                    value={emiMonths}
                    onChange={(e) => setEmiMonths(e.target.value)}
                    className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm text-[#111214] tabular-nums outline-none"
                  />
                </label>
                <label className="text-xs text-[#6B7280] flex flex-col gap-1">
                  Already Paid Months
                  <input
                    type="number"
                    min="0"
                    value={emiPaidMonths}
                    onChange={(e) => setEmiPaidMonths(e.target.value)}
                    className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm text-[#111214] tabular-nums outline-none"
                  />
                </label>
              </div>
              {cards.length > 0 && (
                <select
                  value={emiCardId}
                  onChange={(e) => setEmiCardId(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5E0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
                >
                  <option value="">Bank / Auto-debit (No card)</option>
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      Linked to {c.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
              >
                Save EMI Plan
              </button>
            </form>
          )}

          {emiStats.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center">
              <p className="text-sm font-medium text-[#111214]">No EMI plans yet</p>
              <p className="text-xs text-[#6B7280] mt-1">
                Track installments, remaining tenure, and pay EMIs in one tap.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {emiStats.map(
                ({
                  emi,
                  remainingMonths,
                  remainingAmount,
                  progressPercent,
                  isCompleted,
                }) => {
                  const linkedCard = emi.cardId
                    ? cardNameMap.get(emi.cardId)
                    : undefined;

                  return (
                    <div
                      key={emi.id}
                      className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-[#111214]">
                              {emi.title}
                            </h3>
                            {linkedCard && (
                              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563]">
                                {linkedCard}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                            {formatMoney(emi.monthlyAmount, currency)}/mo ·{" "}
                            {emi.paidMonths}/{emi.totalMonths} paid
                          </p>
                        </div>

                        {isCompleted ? (
                          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#0D9488]">
                            Paid Off
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onPayNextEmi(emi)}
                            className="px-3 py-1.5 rounded-xl bg-[#111214] text-white text-xs font-semibold shrink-0"
                          >
                            Pay EMI
                          </button>
                        )}
                      </div>

                      <div>
                        <div className="h-2 w-full rounded-full bg-[#F1F1EC] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isCompleted ? "bg-[#0D9488]" : "bg-[#111214]"
                            }`}
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#6B7280] tabular-nums">
                          <span>
                            {remainingMonths} months left ({formatMoney(remainingAmount, currency)})
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteEmi(emi.id)}
                            className="text-[#E11D48]"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
