"use client";

import { useState } from "react";
import { SelectSheet } from "./SelectSheet";
import {
  computeAccountStats,
  computeCardStats,
  computeEmiStats,
  formatMoney,
  getTodayKey,
} from "@/lib/calculations";
import type {
  BankAccount,
  CreditCard,
  CurrencyCode,
  EmiPlan,
  Transaction,
} from "@/lib/types";

interface CardsViewProps {
  accounts: BankAccount[];
  cards: CreditCard[];
  emis: EmiPlan[];
  transactions: Transaction[];
  currency: CurrencyCode;
  onPayCardBill: (card: CreditCard, amount: number, accountId?: string) => void;
  onGenerateCardBill: (cardId: string, amount: number) => void;
  onLogCardSpend: (cardId: string) => void;
  onConvertTxToEmi: (
    tx: Transaction,
    params: { totalMonths: number; monthlyAmount: number }
  ) => void;
}

export function CardsView({
  accounts,
  cards,
  emis,
  transactions,
  currency,
  onPayCardBill,
  onGenerateCardBill,
  onLogCardSpend,
  onConvertTxToEmi,
}: CardsViewProps) {
  const [section, setSection] = useState<"cards" | "emis">("cards");
  const [payingCardId, setPayingCardId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payAccountId, setPayAccountId] = useState<string>("");
  const [payAccountError, setPayAccountError] = useState(false);
  const [generatingCardId, setGeneratingCardId] = useState<string | null>(null);
  const [genBillAmount, setGenBillAmount] = useState("");
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [convertingTx, setConvertingTx] = useState<Transaction | null>(null);
  const [emiMonths, setEmiMonths] = useState("6");
  const [emiMonthly, setEmiMonthly] = useState("");

  const { accountStats } = computeAccountStats(accounts, transactions);
  const { cardStats, sharedPools, totalLimit, totalUsed } = computeCardStats(
    cards,
    transactions,
    getTodayKey()
  );
  const emiStats = computeEmiStats(emis, transactions);

  const totalUtil = totalLimit > 0 ? Math.round((totalUsed / totalLimit) * 100) : 0;
  const activeMonthlyEmi = emiStats
    .filter((e) => !e.isCompleted)
    .reduce((s, e) => s + e.emi.monthlyAmount, 0);
  const totalEmiRemaining = emiStats.reduce((s, e) => s + e.remainingAmount, 0);
  const cardNameMap = new Map(cards.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-4">
      {/* Sub-navigation: Card Payments | EMI Payments */}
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
          Card Usage ({cards.length})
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
          EMI Payments ({emis.length})
        </button>
      </div>

      {section === "cards" ? (
        <div className="space-y-4">
          {/* Summary */}
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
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

          {sharedPools.length > 0 && (
            <div className="space-y-2">
              {sharedPools.map((pool) => (
                <div
                  key={pool.groupName}
                  className="bg-[#111214] text-white rounded-2xl p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold">
                        {pool.groupName} · Shared Limit
                      </p>
                      <p className="text-[11px] text-[#9CA3AF] truncate">
                        {pool.cardNames.join(" + ")}
                      </p>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[#10B981]">
                      {pool.utilizationPercent}% used
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#10B981]"
                      style={{
                        width: `${Math.min(100, pool.utilizationPercent)}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#D1D5DB] tabular-nums">
                    <span>Pool used: {formatMoney(pool.used, currency)}</span>
                    <span>
                      {formatMoney(Math.max(0, pool.available), currency)} left
                      of {formatMoney(pool.limit, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {cardStats.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center space-y-1">
              <p className="text-sm font-medium text-[#111214]">
                No credit cards yet
              </p>
              <p className="text-xs text-[#6B7280]">
                Add your cards from Profile &gt; Cards &amp; EMIs to track usage
                and payments here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {cardStats.map(
                ({
                  card,
                  used,
                  available,
                  utilizationPercent,
                  effectiveLimit,
                  sharedPoolUsed,
                  billStatus,
                  transactions: cardTxs,
                }) => {
                  const isPaying = payingCardId === card.id;
                  const isGenerating = generatingCardId === card.id;
                  const isExpanded = expandedCardId === card.id;
                  const highUtil = utilizationPercent >= 75;
                  const linkedEmis = emis.filter(
                    (e) => e.cardId === card.id && e.paidMonths < e.totalMonths
                  );
                  const linkedEmiTotal = linkedEmis.reduce(
                    (s, e) => s + e.monthlyAmount,
                    0
                  );
                  const billRemaining = card.currentBill
                    ? Math.max(
                        0,
                        card.currentBill.amount - card.currentBill.paidAmount
                      )
                    : null;

                  return (
                    <div
                      key={card.id}
                      className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-sm font-semibold text-[#111214]">
                              {card.name}
                            </h3>
                            {card.last4 && (
                              <span className="text-[11px] font-mono text-[#6B7280]">
                                •••• {card.last4}
                              </span>
                            )}
                            {card.sharedLimitGroup && (
                              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#0D9488]">
                                Shared: {card.sharedLimitGroup}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap mt-1">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                                billStatus.state === "all_paid"
                                  ? "bg-[#ECFDF5] text-[#0D9488]"
                                  : billStatus.state === "upcoming_bill"
                                  ? "bg-[#F3F4F6] text-[#374151]"
                                  : billStatus.state === "overdue"
                                  ? "bg-[#FFF1F2] text-[#E11D48]"
                                  : "bg-[#FEF3C7] text-[#92400E]"
                              }`}
                            >
                              {billStatus.badgeText}
                            </span>
                            <span className="text-[11px] text-[#6B7280] tabular-nums">
                              {billStatus.subText}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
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
                              if (isGenerating) {
                                setGeneratingCardId(null);
                              } else {
                                setPayingCardId(null);
                                setGeneratingCardId(card.id);
                                const suggested = used + linkedEmiTotal;
                                setGenBillAmount(
                                  suggested > 0 ? String(suggested) : ""
                                );
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-[#F6F6F3] text-[#111214] text-xs font-semibold"
                          >
                            Bill
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setGeneratingCardId(null);
                              setPayingCardId(isPaying ? null : card.id);
                              setPayAccountError(false);
                              setPayAccountId(
                                accounts.length === 1 ? accounts[0].id : ""
                              );
                              const defaultPay =
                                billRemaining !== null && billRemaining > 0
                                  ? billRemaining
                                  : used;
                              setPayAmount(
                                defaultPay > 0 ? String(defaultPay) : ""
                              );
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
                            {formatMoney(Math.max(0, available), currency)}{" "}
                            {sharedPoolUsed !== undefined ? "pool avail" : "avail"}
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
                            style={{
                              width: `${Math.min(100, utilizationPercent)}%`,
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#6B7280] tabular-nums">
                          <span>
                            {sharedPoolUsed !== undefined
                              ? "Pool limit: "
                              : "Limit: "}
                            {formatMoney(effectiveLimit, currency)}
                          </span>
                          <span>{utilizationPercent}% utilization</span>
                        </div>
                      </div>

                      {card.currentBill && (
                        <div className="rounded-xl bg-[#F6F6F3] px-3 py-2 flex items-center justify-between text-xs tabular-nums">
                          <span className="text-[#4B5563]">
                            Month Bill ({card.currentBill.monthKey}):{" "}
                            <strong className="text-[#111214]">
                              {formatMoney(card.currentBill.amount, currency)}
                            </strong>
                          </span>
                          <span
                            className={`font-semibold ${
                              billRemaining === 0
                                ? "text-[#0D9488]"
                                : "text-[#111214]"
                            }`}
                          >
                            {billRemaining === 0
                              ? "Paid"
                              : `${formatMoney(billRemaining ?? 0, currency)} due`}
                          </span>
                        </div>
                      )}

                      {isGenerating && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const num = parseFloat(genBillAmount);
                            if (!Number.isFinite(num) || num < 0) return;
                            onGenerateCardBill(card.id, num);
                            setGeneratingCardId(null);
                            setGenBillAmount("");
                          }}
                          className="bg-[#F6F6F3] rounded-xl p-3 space-y-2"
                        >
                          <p className="text-[11px] font-semibold text-[#111214]">
                            Generate Month Bill
                          </p>
                          <div className="text-[11px] text-[#6B7280] space-y-0.5 tabular-nums">
                            <p>Card usage: {formatMoney(used, currency)}</p>
                            {linkedEmis.length > 0 && (
                              <p>
                                Linked EMIs ({linkedEmis.length}):{" "}
                                {formatMoney(linkedEmiTotal, currency)}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              inputMode="decimal"
                              step="any"
                              min="0"
                              required
                              placeholder="Bill amount"
                              value={genBillAmount}
                              onChange={(e) => setGenBillAmount(e.target.value)}
                              className="flex-1 rounded-xl border border-[#E5E5E0] bg-white px-3 py-2 text-xs tabular-nums outline-none focus:border-[#111214]"
                            />
                            <button
                              type="submit"
                              className="px-3 py-2 rounded-xl bg-[#111214] text-white text-xs font-semibold"
                            >
                              Save Bill
                            </button>
                          </div>
                        </form>
                      )}

                      {isPaying && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (accounts.length > 1 && !payAccountId) {
                              setPayAccountError(true);
                              return;
                            }
                            const num = parseFloat(payAmount);
                            if (!Number.isFinite(num) || num <= 0) return;
                            onPayCardBill(card, num, payAccountId || undefined);
                            setPayingCardId(null);
                            setPayAmount("");
                            setPayAccountError(false);
                          }}
                          className="space-y-2 pt-2 border-t border-[#F1F1EC]"
                        >
                          {accounts.length > 0 && (
                            <SelectSheet
                              compact
                              hasError={payAccountError}
                              title="Pay From Account"
                              placeholder={
                                accounts.length > 1
                                  ? "Select account to pay from..."
                                  : "Pay from Cash / Unassigned"
                              }
                              value={payAccountId}
                              onChange={(val) => {
                                setPayAccountId(val);
                                setPayAccountError(false);
                              }}
                              options={[
                                ...(accounts.length === 1
                                  ? [{ value: "", label: "Cash / Unassigned" }]
                                  : []),
                                ...accountStats.map(({ account, balance }) => ({
                                  value: account.id,
                                  label: `${account.name}${
                                    account.last4 ? ` •••• ${account.last4}` : ""
                                  }`,
                                  subLabel: formatMoney(balance, currency),
                                })),
                              ]}
                            />
                          )}
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              inputMode="decimal"
                              step="any"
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
                          </div>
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
                          {isExpanded ? "Hide" : "Incoming & Outgoing"} (
                          {cardTxs.length})
                        </button>
                        <span className="text-[11px] text-[#9CA3AF]">
                          {
                            cardTxs.filter((t) => t.isCardPayment).length
                          }{" "}
                          in ·{" "}
                          {
                            cardTxs.filter((t) => !t.isCardPayment).length
                          }{" "}
                          out
                        </span>
                      </div>

                      {isExpanded && (
                        <div className="pt-1 space-y-2">
                          {cardTxs.length === 0 ? (
                            <p className="text-xs text-[#9CA3AF]">
                              No incoming payments or outgoing spends yet.
                            </p>
                          ) : (
                            cardTxs.slice(0, 12).map((tx) => {
                              const canConvert =
                                !tx.isCardPayment &&
                                !tx.emiId &&
                                !tx.isEmiInstallment;
                              const isConvertingThis = convertingTx?.id === tx.id;

                              return (
                                <div
                                  key={tx.id}
                                  className="py-1.5 border-b border-[#F6F6F3] last:border-0 space-y-2"
                                >
                                  <div className="flex items-center justify-between text-xs gap-2">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <p className="text-[#111214] font-medium truncate">
                                          {tx.title}
                                        </p>
                                        {tx.emiId && (
                                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563] shrink-0">
                                            EMI
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[11px] text-[#9CA3AF]">
                                        {tx.isCardPayment
                                          ? "Incoming payment"
                                          : tx.isEmiInstallment
                                          ? "EMI installment"
                                          : "Outgoing spend"}{" "}
                                        · {tx.date}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      {canConvert && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (isConvertingThis) {
                                              setConvertingTx(null);
                                            } else {
                                              const defaultM = 6;
                                              setConvertingTx(tx);
                                              setEmiMonths(String(defaultM));
                                              setEmiMonthly(
                                                String(
                                                  Math.round(
                                                    (tx.amount / defaultM) * 100
                                                  ) / 100
                                                )
                                              );
                                            }
                                          }}
                                          className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-[#F6F6F3] text-[#111214]"
                                        >
                                          {isConvertingThis ? "Cancel" : "To EMI"}
                                        </button>
                                      )}
                                      <span
                                        className={`font-semibold tabular-nums ${
                                          tx.isCardPayment
                                            ? "text-[#0D9488]"
                                            : "text-[#E11D48]"
                                        }`}
                                      >
                                        {tx.isCardPayment ? "+" : "-"}
                                        {formatMoney(tx.amount, currency)}
                                      </span>
                                    </div>
                                  </div>

                                  {isConvertingThis && (
                                    <form
                                      onSubmit={(e) => {
                                        e.preventDefault();
                                        const m = parseInt(emiMonths, 10);
                                        const amt = parseFloat(emiMonthly);
                                        if (
                                          !Number.isFinite(m) ||
                                          m <= 0 ||
                                          !Number.isFinite(amt) ||
                                          amt <= 0
                                        ) {
                                          return;
                                        }
                                        onConvertTxToEmi(tx, {
                                          totalMonths: m,
                                          monthlyAmount: amt,
                                        });
                                        setConvertingTx(null);
                                      }}
                                      className="bg-[#F6F6F3] rounded-xl p-2.5 space-y-2"
                                    >
                                      <div className="flex items-center gap-1 flex-wrap">
                                        {[3, 6, 9, 12, 18, 24].map((m) => (
                                          <button
                                            key={m}
                                            type="button"
                                            onClick={() => {
                                              setEmiMonths(String(m));
                                              setEmiMonthly(
                                                String(
                                                  Math.round(
                                                    (tx.amount / m) * 100
                                                  ) / 100
                                                )
                                              );
                                            }}
                                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                                              emiMonths === String(m)
                                                ? "bg-[#111214] text-white"
                                                : "bg-white text-[#4B5563]"
                                            }`}
                                          >
                                            {m}m
                                          </button>
                                        ))}
                                      </div>
                                      <div className="grid grid-cols-2 gap-2">
                                        <input
                                          type="number"
                                          min="1"
                                          required
                                          placeholder="Months"
                                          value={emiMonths}
                                          onChange={(e) => {
                                            setEmiMonths(e.target.value);
                                            const m = parseInt(e.target.value, 10);
                                            if (m > 0) {
                                              setEmiMonthly(
                                                String(
                                                  Math.round(
                                                    (tx.amount / m) * 100
                                                  ) / 100
                                                )
                                              );
                                            }
                                          }}
                                          className="rounded-lg border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none"
                                        />
                                        <input
                                          type="number"
                                          inputMode="decimal"
                                          step="any"
                                          min="1"
                                          required
                                          placeholder="Monthly EMI"
                                          value={emiMonthly}
                                          onChange={(e) =>
                                            setEmiMonthly(e.target.value)
                                          }
                                          className="rounded-lg border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none"
                                        />
                                      </div>
                                      <button
                                        type="submit"
                                        className="w-full py-2 rounded-lg bg-[#111214] text-white text-xs font-semibold"
                                      >
                                        Convert to {emiMonths}m EMI
                                      </button>
                                    </form>
                                  )}
                                </div>
                              );
                            })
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
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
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
            <p className="text-[11px] text-[#9CA3AF] mt-1">
              Card-linked EMIs update automatically when you pay the card bill.
            </p>
          </div>

          {emiStats.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center space-y-1">
              <p className="text-sm font-medium text-[#111214]">
                No EMI plans yet
              </p>
              <p className="text-xs text-[#6B7280]">
                Create your EMI plans from Profile &gt; Cards &amp; EMIs to pay
                installments here.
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
                  lastPaidDate,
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
                          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#F6F6F3] text-[#4B5563]">
                            Active
                          </span>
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
                        <p className="mt-1.5 text-[11px] text-[#6B7280] tabular-nums">
                          {remainingMonths} months left (
                          {formatMoney(remainingAmount, currency)})
                          {lastPaidDate ? ` · Last paid ${lastPaidDate}` : ""}
                        </p>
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
