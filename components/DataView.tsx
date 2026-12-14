"use client";

import { useRef, useState } from "react";
import { FixedExpensesView } from "./FixedExpensesView";
import { SelectSheet } from "./SelectSheet";
import {
  computeAccountStats,
  formatMoney,
  getTodayKey,
} from "@/lib/calculations";
import {
  CURRENCY_CONFIG,
  type BankAccount,
  type CoinzData,
  type CreditCard,
  type CurrencyCode,
  type EmiPlan,
  type FixedExpense,
} from "@/lib/types";
import type { SyncState } from "@/lib/useCoinzStore";

interface DataViewProps {
  data: CoinzData;
  syncState: SyncState;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onCurrencyChange: (c: CurrencyCode) => void;
  onImportJson: (raw: string) => Promise<{ ok: boolean; error?: string }>;
  onClearAll: () => void;
  onLoadSample: () => void;
  onAddAccount: (acc: Omit<BankAccount, "id" | "createdAt">) => void;
  onUpdateAccount: (id: string, acc: Omit<BankAccount, "id" | "createdAt">) => void;
  onDeleteAccount: (id: string) => void;
  onAddCard: (card: Omit<CreditCard, "id" | "createdAt">) => void;
  onUpdateCard: (id: string, card: Omit<CreditCard, "id" | "createdAt">) => void;
  onDeleteCard: (id: string) => void;
  onAddEmi: (emi: Omit<EmiPlan, "id" | "createdAt">) => void;
  onUpdateEmi: (id: string, emi: Omit<EmiPlan, "id" | "createdAt">) => void;
  onDeleteEmi: (id: string) => void;
  onAddFixed: (item: Omit<FixedExpense, "id" | "createdAt">) => void;
  onUpdateFixed: (id: string, item: Omit<FixedExpense, "id" | "createdAt">) => void;
  onDeleteFixed: (id: string) => void;
  onPayFixed: (item: FixedExpense) => void;
  initialView?: "menu" | "accounts" | "cards" | "fixed" | "json";
}

export function DataView({
  data,
  syncState,
  canInstallPwa,
  onInstallPwa,
  onCurrencyChange,
  onImportJson,
  onClearAll,
  onLoadSample,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
  onAddEmi,
  onUpdateEmi,
  onDeleteEmi,
  onAddFixed,
  onUpdateFixed,
  onDeleteFixed,
  onPayFixed,
  initialView = "menu",
}: DataViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<"menu" | "accounts" | "cards" | "fixed" | "json">(
    initialView
  );
  const [manageTab, setManageTab] = useState<"cards" | "emis">("cards");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);

  // Bank Account add/edit state
  const [showAccForm, setShowAccForm] = useState(false);
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [accName, setAccName] = useState("");
  const [accLast4, setAccLast4] = useState("");
  const [accOpening, setAccOpening] = useState("");

  // Card add/edit state
  const [showCardForm, setShowCardForm] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardName, setCardName] = useState("");
  const [last4, setLast4] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const [sharedLimitGroup, setSharedLimitGroup] = useState("");
  const [initialUsed, setInitialUsed] = useState("");
  const [billingDay, setBillingDay] = useState("15");
  const [dueDay, setDueDay] = useState("5");

  // EMI add/edit state
  const [showEmiForm, setShowEmiForm] = useState(false);
  const [editingEmiId, setEditingEmiId] = useState<string | null>(null);
  const [emiTitle, setEmiTitle] = useState("");
  const [emiTotal, setEmiTotal] = useState("");
  const [emiMonthly, setEmiMonthly] = useState("");
  const [emiMonths, setEmiMonths] = useState("12");
  const [emiPaidMonths, setEmiPaidMonths] = useState("0");
  const [emiCardId, setEmiCardId] = useState("");

  const accounts = data.accounts ?? [];
  const { accountStats, totalBalance } = computeAccountStats(
    accounts,
    data.transactions
  );
  const cards = data.cards ?? [];
  const emis = data.emis ?? [];
  const fixedExpenses = data.fixedExpenses ?? [];
  const totalFixedMonthly = fixedExpenses
    .filter((f) => f.active)
    .reduce((s, f) => s + f.amount, 0);
  const existingGroups = Array.from(
    new Set(
      cards
        .map((c) => c.sharedLimitGroup?.trim())
        .filter((g): g is string => Boolean(g))
    )
  );
  const cardNameMap = new Map(cards.map((c) => [c.id, c.name]));

  const jsonString = JSON.stringify(data, null, 2);
  const fileName = `coinz-data-${getTodayKey()}.json`;

  function resetAccForm() {
    setEditingAccId(null);
    setAccName("");
    setAccLast4("");
    setAccOpening("");
    setShowAccForm(false);
  }

  function startEditAcc(acc: BankAccount) {
    setEditingAccId(acc.id);
    setAccName(acc.name);
    setAccLast4(acc.last4 ?? "");
    setAccOpening(String(acc.openingBalance));
    setShowAccForm(true);
  }

  function handleSaveAcc(e: React.FormEvent) {
    e.preventDefault();
    if (!accName.trim()) return;
    const payload = {
      name: accName.trim(),
      last4: accLast4.trim().slice(0, 4) || undefined,
      openingBalance: parseFloat(accOpening) || 0,
    };
    if (editingAccId) {
      onUpdateAccount(editingAccId, payload);
    } else {
      onAddAccount(payload);
    }
    resetAccForm();
  }

  function resetCardForm() {
    setEditingCardId(null);
    setCardName("");
    setLast4("");
    setCreditLimit("");
    setSharedLimitGroup("");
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
    setSharedLimitGroup(card.sharedLimitGroup ?? "");
    setInitialUsed(card.initialUsed ? String(card.initialUsed) : "");
    setBillingDay(String(card.billingDay));
    setDueDay(String(card.dueDay));
    setShowCardForm(true);
  }

  function handleSaveCard(e: React.FormEvent) {
    e.preventDefault();
    const limitNum = parseFloat(creditLimit);
    if (!cardName.trim() || !Number.isFinite(limitNum) || limitNum <= 0) return;
    const payload = {
      name: cardName.trim(),
      last4: last4.trim().slice(0, 4) || undefined,
      creditLimit: limitNum,
      sharedLimitGroup: sharedLimitGroup.trim() || undefined,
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

  function resetEmiForm() {
    setEditingEmiId(null);
    setEmiTitle("");
    setEmiTotal("");
    setEmiMonthly("");
    setEmiMonths("12");
    setEmiPaidMonths("0");
    setEmiCardId("");
    setShowEmiForm(false);
  }

  function startEditEmi(emi: EmiPlan) {
    setEditingEmiId(emi.id);
    setEmiTitle(emi.title);
    setEmiTotal(String(emi.totalAmount));
    setEmiMonthly(String(emi.monthlyAmount));
    setEmiMonths(String(emi.totalMonths));
    setEmiPaidMonths(String(emi.paidMonths));
    setEmiCardId(emi.cardId ?? "");
    setShowEmiForm(true);
  }

  function handleSaveEmi(e: React.FormEvent) {
    e.preventDefault();
    const monthsNum = parseInt(emiMonths, 10);
    const monthlyNum = parseFloat(emiMonthly);
    const totalNum = parseFloat(emiTotal) || monthlyNum * monthsNum;
    const paidNum = Math.min(
      monthsNum,
      Math.max(0, parseInt(emiPaidMonths, 10) || 0)
    );

    if (
      !emiTitle.trim() ||
      !Number.isFinite(monthlyNum) ||
      monthlyNum <= 0 ||
      !Number.isFinite(monthsNum) ||
      monthsNum <= 0
    ) {
      return;
    }

    const payload = {
      title: emiTitle.trim(),
      cardId: emiCardId || undefined,
      totalAmount: totalNum,
      monthlyAmount: monthlyNum,
      totalMonths: monthsNum,
      paidMonths: paidNum,
      startDate: getTodayKey(),
    };
    if (editingEmiId) {
      onUpdateEmi(editingEmiId, payload);
    } else {
      onAddEmi(payload);
    }
    resetEmiForm();
  }

  function handleDownload() {
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Downloaded ${fileName}`);
  }

  async function handleShare() {
    const file = new File([jsonString], fileName, { type: "application/json" });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: "Coinz Money Flow JSON",
          text: "My Coinz money flow backup JSON",
          files: [file],
        });
        setStatusMsg("Shared JSON file");
        return;
      } catch {
        // Fallback to download
      }
    }
    handleDownload();
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await onImportJson(text);
    setStatusMsg(
      res.ok ? "Imported JSON & synced to disk" : res.error ?? "Import failed"
    );
    e.target.value = "";
  }

  if (view === "menu") {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#111214]">Profile</h2>
          <p className="text-xs text-[#6B7280]">
            Manage cards, EMI plans &amp; portable JSON
          </p>
        </div>

        {/* Navigation Menu */}
        <div className="bg-white rounded-2xl border border-[#E5E5E0] divide-y divide-[#F1F1EC] overflow-hidden">
          <button
            type="button"
            onClick={() => setView("accounts")}
            className="w-full px-4 py-4 flex items-center justify-between text-left active:bg-[#F9F9F7]"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#F6F6F3] flex items-center justify-center text-[#111214]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 22h18" />
                  <path d="M6 18v-7" />
                  <path d="M10 18v-7" />
                  <path d="M14 18v-7" />
                  <path d="M18 18v-7" />
                  <path d="M12 2 2 7h20z" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-[#111214]">
                  Bank Accounts
                </p>
                <p className="text-xs text-[#6B7280] tabular-nums">
                  {accounts.length} accounts · {formatMoney(totalBalance, data.currency)}
                </p>
              </div>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setView("cards")}
            className="w-full px-4 py-4 flex items-center justify-between text-left active:bg-[#F9F9F7]"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#F6F6F3] flex items-center justify-center text-[#111214]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="14" x="2" y="5" rx="2" />
                  <line x1="2" x2="22" y1="10" y2="10" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-[#111214]">
                  Cards &amp; EMIs
                </p>
                <p className="text-xs text-[#6B7280]">
                  {cards.length} cards · {emis.length} EMI plans
                </p>
              </div>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setView("fixed")}
            className="w-full px-4 py-4 flex items-center justify-between text-left active:bg-[#F9F9F7]"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#F6F6F3] flex items-center justify-center text-[#111214]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                  <line x1="16" x2="16" y1="2" y2="6" />
                  <line x1="8" x2="8" y1="2" y2="6" />
                  <line x1="3" x2="21" y1="10" y2="10" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-[#111214]">
                  Fixed Expenses
                </p>
                <p className="text-xs text-[#6B7280] tabular-nums">
                  {fixedExpenses.length} items · {formatMoney(totalFixedMonthly, data.currency)}/mo
                </p>
              </div>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setView("json")}
            className="w-full px-4 py-4 flex items-center justify-between text-left active:bg-[#F9F9F7]"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#F6F6F3] flex items-center justify-center text-[#111214]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <path d="M14 2v6h6" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-[#111214]">
                  JSON Backup &amp; Settings
                </p>
                <p className="text-xs text-[#6B7280]">
                  {data.currency} · Send, export, import &amp; PWA
                </p>
              </div>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>

        {/* Sync Status Card */}
        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">JSON File Sync</p>
            <p className="text-sm font-semibold text-[#111214] mt-0.5">
              {syncState === "synced"
                ? "Saved to data/coinz-data.json"
                : syncState === "saving"
                ? "Writing JSON..."
                : syncState === "offline"
                ? "Offline (cached locally)"
                : "Loading..."}
            </p>
          </div>
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              syncState === "synced"
                ? "bg-[#0D9488]"
                : syncState === "offline"
                ? "bg-[#D97706]"
                : "bg-[#9CA3AF]"
            }`}
          />
        </div>
      </div>
    );
  }

  if (view === "accounts") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setView("menu")}
            className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214]"
            aria-label="Back to Profile"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <div>
            <h2 className="text-base font-semibold text-[#111214]">
              Bank Accounts
            </h2>
            <p className="text-xs text-[#6B7280]">Profile &gt; Bank Accounts</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
              Total Balance
            </p>
            <p className="text-xl font-semibold text-[#111214] tabular-nums mt-0.5">
              {formatMoney(totalBalance, data.currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (showAccForm) resetAccForm();
              else setShowAccForm(true);
            }}
            className="px-3.5 py-2 rounded-full bg-[#111214] text-white text-xs font-semibold"
          >
            {showAccForm ? "Close" : "+ Add Account"}
          </button>
        </div>

        {showAccForm && (
          <form
            onSubmit={handleSaveAcc}
            className="bg-white rounded-2xl border-2 border-[#111214] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#111214]">
                {editingAccId ? "Edit Account" : "Add Bank Account"}
              </span>
              <button
                type="button"
                onClick={resetAccForm}
                className="text-xs text-[#6B7280]"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Account name (e.g. HDFC)"
                value={accName}
                onChange={(e) => setAccName(e.target.value)}
                className="col-span-2 rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm outline-none focus:border-[#111214]"
              />
              <input
                type="text"
                maxLength={4}
                inputMode="numeric"
                placeholder="Last 4"
                value={accLast4}
                onChange={(e) => setAccLast4(e.target.value)}
                className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#111214]"
              />
            </div>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="Opening balance"
              value={accOpening}
              onChange={(e) => setAccOpening(e.target.value)}
              className="w-full rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#111214]"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
            >
              {editingAccId ? "Save Changes" : "Save Account"}
            </button>
          </form>
        )}

        {accountStats.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center">
            <p className="text-sm font-medium text-[#111214]">No accounts yet</p>
            <p className="text-xs text-[#6B7280] mt-1">
              Add your bank accounts to pay bills, log income, and track balances.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {accountStats.map(({ account, balance }) => (
              <div
                key={account.id}
                className="bg-white rounded-2xl border border-[#E5E5E0] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-[#111214]">
                      {account.name}
                    </p>
                    {account.last4 && (
                      <span className="text-[11px] font-mono text-[#6B7280]">
                        •••• {account.last4}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[#0D9488] tabular-nums mt-0.5">
                    Balance: {formatMoney(balance, data.currency)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditAcc(account)}
                    className="px-3 py-1.5 rounded-xl bg-[#F6F6F3] text-[#111214] text-xs font-semibold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAccount(account.id)}
                    className="text-xs text-[#E11D48] px-1"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (view === "fixed") {
    return (
      <FixedExpensesView
        fixedExpenses={fixedExpenses}
        accounts={accounts}
        currency={data.currency}
        onBack={() => setView("menu")}
        onAdd={onAddFixed}
        onUpdate={onUpdateFixed}
        onDelete={onDeleteFixed}
        onPayMonth={onPayFixed}
      />
    );
  }

  if (view === "cards") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setView("menu")}
            className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214]"
            aria-label="Back to Profile"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <div>
            <h2 className="text-base font-semibold text-[#111214]">
              Manage Cards &amp; EMIs
            </h2>
            <p className="text-xs text-[#6B7280]">
              Profile &gt; Cards
            </p>
          </div>
        </div>

        {/* Cards | EMIs Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EAEAE4]">
          <button
            type="button"
            onClick={() => setManageTab("cards")}
            className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
              manageTab === "cards"
                ? "bg-white text-[#111214] shadow-xs"
                : "text-[#6B7280]"
            }`}
          >
            Credit Cards ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => setManageTab("emis")}
            className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
              manageTab === "emis"
                ? "bg-white text-[#111214] shadow-xs"
                : "text-[#6B7280]"
            }`}
          >
            EMI Plans ({emis.length})
          </button>
        </div>

        {manageTab === "cards" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#6B7280]">
                Configure limits, shared pools &amp; dates
              </p>
              <button
                type="button"
                onClick={() => {
                  if (showCardForm) resetCardForm();
                  else setShowCardForm(true);
                }}
                className="px-3.5 py-2 rounded-full bg-[#111214] text-white text-xs font-semibold"
              >
                {showCardForm ? "Close" : "+ Add Card"}
              </button>
            </div>

            {showCardForm && (
              <form
                onSubmit={handleSaveCard}
                className="bg-white rounded-2xl border-2 border-[#111214] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111214]">
                    {editingCardId ? "Edit Card" : "Add New Card"}
                  </span>
                  <button
                    type="button"
                    onClick={resetCardForm}
                    className="text-xs text-[#6B7280]"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Card name"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    className="col-span-2 rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm outline-none focus:border-[#111214]"
                  />
                  <input
                    type="text"
                    maxLength={4}
                    inputMode="numeric"
                    placeholder="Last 4"
                    value={last4}
                    onChange={(e) => setLast4(e.target.value)}
                    className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#111214]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    required
                    min="1"
                    placeholder="Credit limit"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(e.target.value)}
                    className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#111214]"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    placeholder="Opening used"
                    value={initialUsed}
                    onChange={(e) => setInitialUsed(e.target.value)}
                    className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#111214]"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    list="profile-shared-groups"
                    placeholder="Shared limit group (e.g. Axis Bank)"
                    value={sharedLimitGroup}
                    onChange={(e) => setSharedLimitGroup(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm outline-none focus:border-[#111214]"
                  />
                  {existingGroups.length > 0 && (
                    <datalist id="profile-shared-groups">
                      {existingGroups.map((g) => (
                        <option key={g} value={g} />
                      ))}
                    </datalist>
                  )}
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
                      className="rounded-xl border border-[#E5E5E0] px-3 py-1.5 text-sm text-[#111214] tabular-nums outline-none"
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
                      className="rounded-xl border border-[#E5E5E0] px-3 py-1.5 text-sm text-[#111214] tabular-nums outline-none"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
                >
                  {editingCardId ? "Save Changes" : "Save Card"}
                </button>
              </form>
            )}

            {cards.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center">
                <p className="text-sm font-medium text-[#111214]">No cards yet</p>
                <p className="text-xs text-[#6B7280] mt-1">
                  Tap + Add Card to add your credit cards.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {cards.map((card) => (
                  <div
                    key={card.id}
                    className="bg-white rounded-2xl border border-[#E5E5E0] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-semibold text-[#111214]">
                          {card.name}
                        </p>
                        {card.last4 && (
                          <span className="text-[11px] font-mono text-[#6B7280]">
                            •••• {card.last4}
                          </span>
                        )}
                        {card.sharedLimitGroup && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#0D9488]">
                            {card.sharedLimitGroup}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                        Limit {formatMoney(card.creditLimit, data.currency)} · Bill{" "}
                        {card.billingDay} · Due {card.dueDay}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditCard(card)}
                        className="px-3 py-1.5 rounded-xl bg-[#F6F6F3] text-[#111214] text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCard(card.id)}
                        className="text-xs text-[#E11D48] px-1"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#6B7280]">
                Create &amp; edit card or bank EMI plans
              </p>
              <button
                type="button"
                onClick={() => {
                  if (showEmiForm) resetEmiForm();
                  else setShowEmiForm(true);
                }}
                className="px-3.5 py-2 rounded-full bg-[#111214] text-white text-xs font-semibold"
              >
                {showEmiForm ? "Close" : "+ Add EMI"}
              </button>
            </div>

            {showEmiForm && (
              <form
                onSubmit={handleSaveEmi}
                className="bg-white rounded-2xl border-2 border-[#111214] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111214]">
                    {editingEmiId ? "Edit EMI Plan" : "Add EMI Plan"}
                  </span>
                  <button
                    type="button"
                    onClick={resetEmiForm}
                    className="text-xs text-[#6B7280]"
                  >
                    Cancel
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="EMI title (e.g. iPhone, Laptop)"
                  value={emiTitle}
                  onChange={(e) => setEmiTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm outline-none focus:border-[#111214]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    required
                    min="1"
                    placeholder="Monthly EMI"
                    value={emiMonthly}
                    onChange={(e) => setEmiMonthly(e.target.value)}
                    className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#111214]"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="1"
                    placeholder="Total amount (opt)"
                    value={emiTotal}
                    onChange={(e) => setEmiTotal(e.target.value)}
                    className="rounded-xl border border-[#E5E5E0] px-3 py-2 text-sm tabular-nums outline-none focus:border-[#111214]"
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
                      className="rounded-xl border border-[#E5E5E0] px-3 py-1.5 text-sm text-[#111214] tabular-nums outline-none"
                    />
                  </label>
                  <label className="text-xs text-[#6B7280] flex flex-col gap-1">
                    Paid Months
                    <input
                      type="number"
                      min="0"
                      value={emiPaidMonths}
                      onChange={(e) => setEmiPaidMonths(e.target.value)}
                      className="rounded-xl border border-[#E5E5E0] px-3 py-1.5 text-sm text-[#111214] tabular-nums outline-none"
                    />
                  </label>
                </div>
                {cards.length > 0 && (
                  <SelectSheet
                    value={emiCardId}
                    onChange={setEmiCardId}
                    title="Linked Card"
                    placeholder="Bank / Auto-debit (No card)"
                    options={[
                      { value: "", label: "Bank / Auto-debit (No card)" },
                      ...cards.map((c) => ({
                        value: c.id,
                        label: `Linked to ${c.name}`,
                        subLabel: c.last4 ? `•••• ${c.last4}` : undefined,
                      })),
                    ]}
                  />
                )}
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
                >
                  {editingEmiId ? "Save Changes" : "Save EMI Plan"}
                </button>
              </form>
            )}

            {emis.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center">
                <p className="text-sm font-medium text-[#111214]">
                  No EMI plans yet
                </p>
                <p className="text-xs text-[#6B7280] mt-1">
                  Tap + Add EMI to set up your installment plans.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {emis.map((emi) => {
                  const linked = emi.cardId ? cardNameMap.get(emi.cardId) : undefined;
                  return (
                    <div
                      key={emi.id}
                      className="bg-white rounded-2xl border border-[#E5E5E0] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-semibold text-[#111214]">
                            {emi.title}
                          </p>
                          {linked && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563]">
                              {linked}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                          {formatMoney(emi.monthlyAmount, data.currency)}/mo ·{" "}
                          {emi.paidMonths}/{emi.totalMonths} paid
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditEmi(emi)}
                          className="px-3 py-1.5 rounded-xl bg-[#F6F6F3] text-[#111214] text-xs font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEmi(emi.id)}
                          className="text-xs text-[#E11D48] px-1"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setView("menu")}
          className="w-8 h-8 rounded-full bg-white border border-[#E5E5E0] flex items-center justify-center text-[#111214]"
          aria-label="Back to Profile"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <div>
          <h2 className="text-base font-semibold text-[#111214]">
            JSON Backup &amp; Settings
          </h2>
          <p className="text-xs text-[#6B7280]">Profile &gt; JSON &amp; Settings</p>
        </div>
      </div>

      {/* Send / Export / Import JSON */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3">
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
          Send &amp; Track JSON
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleShare}
            className="py-2.5 px-3 rounded-xl bg-[#111214] text-white text-xs font-semibold"
          >
            Send / Share JSON
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="py-2.5 px-3 rounded-xl bg-[#F6F6F3] text-[#111214] text-xs font-semibold"
          >
            Download .json
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#D1D5DB] text-xs font-semibold text-[#4B5563]"
        >
          Import / Restore from .json file
        </button>

        {statusMsg && (
          <p className="text-xs text-[#0D9488] font-medium text-center">
            {statusMsg}
          </p>
        )}
      </div>

      {/* Currency */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-2">
        <label className="block text-xs font-medium text-[#6B7280] uppercase tracking-wider">
          Currency
        </label>
        <SelectSheet
          value={data.currency}
          onChange={(val) => onCurrencyChange(val as CurrencyCode)}
          title="Select Currency"
          options={(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map(
            (code) => ({
              value: code,
              label: CURRENCY_CONFIG[code].label,
            })
          )}
        />
      </div>

      {/* PWA Install */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-2">
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
          Mobile App (PWA)
        </p>
        {canInstallPwa ? (
          <button
            type="button"
            onClick={onInstallPwa}
            className="w-full py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold"
          >
            Install Coinz on Home Screen
          </button>
        ) : (
          <p className="text-xs text-[#6B7280] leading-relaxed">
            On iPhone: tap <strong className="text-[#111214]">Share</strong> →{" "}
            <strong className="text-[#111214]">Add to Home Screen</strong>. On
            Android Chrome: tap{" "}
            <strong className="text-[#111214]">Menu</strong> →{" "}
            <strong className="text-[#111214]">Install App</strong>.
          </p>
        )}
      </div>

      {/* Raw JSON & Reset */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => setShowRaw(!showRaw)}
            className="font-semibold text-[#111214]"
          >
            {showRaw ? "Hide" : "Inspect"} Raw JSON ({data.transactions.length}{" "}
            entries)
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLoadSample}
              className="text-[#6B7280]"
            >
              Load Sample
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="text-[#E11D48] font-medium"
            >
              Clear All
            </button>
          </div>
        </div>

        {showRaw && (
          <pre className="max-h-56 overflow-auto rounded-xl bg-[#111214] text-[#E5E7EB] p-3 text-[11px] font-mono leading-relaxed">
            {jsonString}
          </pre>
        )}
      </div>
    </div>
  );
}
