"use client";

import { useEffect, useState } from "react";
import { getTodayKey } from "@/lib/calculations";
import type { PeriodMode } from "@/lib/types";
import { useCoinzStore } from "@/lib/useCoinzStore";
import { AnalyticsView } from "./AnalyticsView";
import { BudgetsView } from "./BudgetsView";
import { CardsView } from "./CardsView";
import { DataView } from "./DataView";
import { FlowView } from "./FlowView";
import { QuickAddSheet } from "./QuickAddSheet";

type TabId = "flow" | "charts" | "cards" | "budgets" | "data";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function CoinzApp() {
  const {
    data,
    syncState,
    addTransaction,
    deleteTransaction,
    upsertBudget,
    deleteBudget,
    addAccount,
    updateAccount,
    deleteAccount,
    addCard,
    updateCard,
    deleteCard,
    payCardBill,
    generateCardBill,
    addEmi,
    updateEmi,
    deleteEmi,
    convertTxToEmi,
    addFixedExpense,
    updateFixedExpense,
    deleteFixedExpense,
    payFixedExpense,
    setCurrency,
    importJsonData,
    clearAllData,
    loadSampleData,
  } = useCoinzStore();

  const [tab, setTab] = useState<TabId>("flow");
  const [period, setPeriod] = useState<PeriodMode>("month");
  const [anchorDate, setAnchorDate] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [defaultCardId, setDefaultCardId] = useState<string | undefined>(
    undefined
  );
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const effectiveAnchor = anchorDate ?? (data ? getTodayKey() : "2026-01-01");

  useEffect(() => {
    const pwaDisabled =
      process.env.NEXT_PUBLIC_DISABLE_PWA === "true" ||
      (process.env.NODE_ENV === "development" &&
        process.env.NEXT_PUBLIC_ENABLE_PWA !== "true");

    if ("serviceWorker" in navigator) {
      if (pwaDisabled) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});
        if ("caches" in window) {
          caches
            .keys()
            .then((keys) =>
              Promise.all(
                keys
                  .filter((k) => k.startsWith("coinz-"))
                  .map((k) => caches.delete(k))
              )
            )
            .catch(() => {});
        }
      } else {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // ignore SW registration failure in unsupported contexts
        });
      }
    }

    if (pwaDisabled) return;

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  async function handleInstallPwa() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  function openQuickAdd(opts?: { cardId?: string }) {
    setDefaultCardId(opts?.cardId);
    setQuickAddOpen(true);
  }

  return (
    <div className="w-full max-w-[430px] min-h-[100dvh] bg-[#F6F6F3] sm:border-x sm:border-[#E2E2DC] flex flex-col relative">
      {/* Minimal Header */}
      <header className="sticky top-0 z-20 bg-[#F6F6F3]/90 backdrop-blur-md px-5 pt-4 pb-3 flex items-center justify-between border-b border-[#EAEAE4]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#111214] ring-2 ring-[#10B981]/30" />
          <h1 className="text-base font-semibold tracking-tight text-[#111214]">
            Coinz
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setTab(tab === "data" ? "flow" : "data")}
          className="flex items-center gap-1.5 text-[11px] font-medium text-[#111214] bg-white border border-[#E5E5E0] px-3 py-1.5 rounded-full"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              syncState === "synced"
                ? "bg-[#0D9488]"
                : syncState === "offline"
                ? "bg-[#D97706]"
                : "bg-[#9CA3AF]"
            }`}
          />
          {tab === "data" ? "Back" : "Profile"}
        </button>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 px-4 pt-4 pb-28 overflow-y-auto">
        {!data ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-36 rounded-3xl bg-[#EAEAE4]" />
            <div className="h-20 rounded-2xl bg-[#EAEAE4]" />
            <div className="h-20 rounded-2xl bg-[#EAEAE4]" />
          </div>
        ) : (
          <>
            {tab === "flow" && (
              <FlowView
                transactions={data.transactions}
                accounts={data.accounts ?? []}
                cards={data.cards ?? []}
                currency={data.currency}
                period={period}
                anchorDate={effectiveAnchor}
                onPeriodChange={setPeriod}
                onAnchorChange={setAnchorDate}
                onDeleteTx={deleteTransaction}
              />
            )}
            {tab === "charts" && (
              <AnalyticsView
                transactions={data.transactions}
                currency={data.currency}
                period={period}
                anchorDate={effectiveAnchor}
                onPeriodChange={setPeriod}
                onAnchorChange={setAnchorDate}
              />
            )}
            {tab === "cards" && (
              <CardsView
                accounts={data.accounts ?? []}
                cards={data.cards ?? []}
                emis={data.emis ?? []}
                transactions={data.transactions}
                currency={data.currency}
                onPayCardBill={payCardBill}
                onGenerateCardBill={generateCardBill}
                onLogCardSpend={(cardId) => openQuickAdd({ cardId })}
                onConvertTxToEmi={convertTxToEmi}
              />
            )}
            {tab === "budgets" && (
              <BudgetsView
                budgets={data.budgets}
                transactions={data.transactions}
                currency={data.currency}
                anchorDate={effectiveAnchor}
                onAnchorChange={setAnchorDate}
                onUpsertBudget={upsertBudget}
                onDeleteBudget={deleteBudget}
              />
            )}
            {tab === "data" && (
              <DataView
                data={data}
                syncState={syncState}
                canInstallPwa={Boolean(installPrompt)}
                onInstallPwa={handleInstallPwa}
                onCurrencyChange={setCurrency}
                onImportJson={importJsonData}
                onClearAll={clearAllData}
                onLoadSample={loadSampleData}
                onAddAccount={addAccount}
                onUpdateAccount={updateAccount}
                onDeleteAccount={deleteAccount}
                onAddCard={addCard}
                onUpdateCard={updateCard}
                onDeleteCard={deleteCard}
                onAddEmi={addEmi}
                onUpdateEmi={updateEmi}
                onDeleteEmi={deleteEmi}
                onAddFixed={addFixedExpense}
                onUpdateFixed={updateFixedExpense}
                onDeleteFixed={deleteFixedExpense}
                onPayFixed={payFixedExpense}
              />
            )}
          </>
        )}
      </main>

      {/* Floating + Quick Add Button */}
      <div className="fixed bottom-20 left-0 right-0 flex justify-center pointer-events-none z-30">
        <div className="w-full max-w-[430px] px-4 flex justify-end">
          <button
            type="button"
            onClick={() => openQuickAdd()}
            className="pointer-events-auto w-13 h-13 rounded-full bg-[#111214] text-white shadow-lg flex items-center justify-center active:scale-95 transition-transform"
            aria-label="Add income or expense"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </svg>
          </button>
        </div>
      </div>

      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex justify-center">
        <div className="w-full max-w-[430px] bg-white/95 backdrop-blur-md border-t border-[#E5E5E0] px-2 pt-2 pb-safe grid grid-cols-5">
          {(
            [
              {
                id: "flow",
                label: "Flow",
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12h18" />
                    <path d="M3 6h18" />
                    <path d="M3 18h12" />
                  </svg>
                ),
              },
              {
                id: "charts",
                label: "Charts",
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3v18h18" />
                    <path d="M18 17V9" />
                    <path d="M13 17V5" />
                    <path d="M8 17v-3" />
                  </svg>
                ),
              },
              {
                id: "cards",
                label: "Cards",
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="20" height="14" x="2" y="5" rx="2" />
                    <line x1="2" x2="22" y1="10" y2="10" />
                  </svg>
                ),
              },
              {
                id: "budgets",
                label: "Budgets",
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                ),
              },
              {
                id: "data",
                label: "Profile",
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                ),
              },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center gap-1 py-1 text-[11px] font-medium transition-colors ${
                  active ? "text-[#111214]" : "text-[#9CA3AF]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Add Bottom Sheet */}
      {data && (
        <QuickAddSheet
          key={`${quickAddOpen}-${defaultCardId ?? "none"}`}
          open={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
          onAdd={addTransaction}
          currency={data.currency}
          accounts={data.accounts ?? []}
          cards={data.cards ?? []}
          defaultCardId={defaultCardId}
        />
      )}
    </div>
  );
}
