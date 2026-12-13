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
import { TripsView } from "./TripsView";

type TabId = "flow" | "charts" | "cards" | "trips" | "budgets" | "data";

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
    addTrip,
    toggleTripStatus,
    deleteTrip,
    upsertBudget,
    deleteBudget,
    addCard,
    updateCard,
    deleteCard,
    payCardBill,
    addEmi,
    payNextEmi,
    deleteEmi,
    setCurrency,
    importJsonData,
    clearAllData,
    loadSampleData,
  } = useCoinzStore();

  const [tab, setTab] = useState<TabId>("flow");
  const [period, setPeriod] = useState<PeriodMode>("month");
  const [anchorDate, setAnchorDate] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [defaultTripId, setDefaultTripId] = useState<string | undefined>(
    undefined
  );
  const [defaultCardId, setDefaultCardId] = useState<string | undefined>(
    undefined
  );
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const effectiveAnchor = anchorDate ?? (data ? getTodayKey() : "2026-01-01");

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // ignore SW registration failure in unsupported contexts
      });
    }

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

  function openQuickAdd(opts?: { tripId?: string; cardId?: string }) {
    setDefaultTripId(opts?.tripId);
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
          onClick={() => setTab("data")}
          className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B7280] bg-white border border-[#E5E5E0] px-2.5 py-1 rounded-full"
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
          {syncState === "synced"
            ? "JSON Synced"
            : syncState === "saving"
            ? "Saving..."
            : syncState === "offline"
            ? "Offline"
            : "Loading"}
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
                trips={data.trips}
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
                cards={data.cards ?? []}
                emis={data.emis ?? []}
                transactions={data.transactions}
                currency={data.currency}
                onAddCard={addCard}
                onUpdateCard={updateCard}
                onDeleteCard={deleteCard}
                onPayCardBill={payCardBill}
                onLogCardSpend={(cardId) => openQuickAdd({ cardId })}
                onAddEmi={addEmi}
                onPayNextEmi={payNextEmi}
                onDeleteEmi={deleteEmi}
              />
            )}
            {tab === "trips" && (
              <TripsView
                trips={data.trips}
                transactions={data.transactions}
                currency={data.currency}
                onAddTrip={addTrip}
                onToggleTripStatus={toggleTripStatus}
                onDeleteTrip={deleteTrip}
                onLogTripExpense={(tripId) => openQuickAdd({ tripId })}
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
                id: "trips",
                label: "Trips",
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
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
          key={`${quickAddOpen}-${defaultTripId ?? "none"}-${defaultCardId ?? "none"}`}
          open={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
          onAdd={addTransaction}
          currency={data.currency}
          trips={data.trips}
          cards={data.cards ?? []}
          defaultTripId={defaultTripId}
          defaultCardId={defaultCardId}
        />
      )}
    </div>
  );
}
