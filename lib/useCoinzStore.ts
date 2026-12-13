"use client";

import { useCallback, useEffect, useState } from "react";
import { getTodayKey } from "./calculations";
import { createEmptyData, createStarterData } from "./seed";
import type {
  BankAccount,
  Budget,
  CoinzData,
  CreditCard,
  CurrencyCode,
  EmiPlan,
  FixedExpense,
  Transaction,
  Trip,
} from "./types";

const LOCAL_CACHE_KEY = "coinz_data_cache_v1";

export type SyncState = "loading" | "synced" | "saving" | "offline";

export function useCoinzStore() {
  const [data, setData] = useState<CoinzData | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("loading");

  useEffect(() => {
    let active = true;

    async function load() {
      // Load cached copy immediately if available for instant PWA render
      try {
        const cached = localStorage.getItem(LOCAL_CACHE_KEY);
        if (cached && active) {
          setData(JSON.parse(cached) as CoinzData);
        }
      } catch {
        // ignore cache parse errors
      }

      try {
        const res = await fetch("/api/data", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load");
        const serverData = (await res.json()) as CoinzData;
        if (!active) return;
        setData(serverData);
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(serverData));
        setSyncState("synced");
      } catch {
        if (!active) return;
        setData((prev) => prev ?? createStarterData());
        setSyncState("offline");
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback(async (next: CoinzData) => {
    const stamped: CoinzData = {
      ...next,
      accounts: next.accounts ?? [],
      cards: next.cards ?? [],
      emis: next.emis ?? [],
      fixedExpenses: next.fixedExpenses ?? [],
      updatedAt: new Date().toISOString(),
    };
    setData(stamped);
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(stamped));
    } catch {
      // ignore quota errors
    }

    setSyncState("saving");
    try {
      const res = await fetch("/api/data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stamped),
      });
      if (!res.ok) throw new Error("Save failed");
      const saved = (await res.json()) as CoinzData;
      setData(saved);
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(saved));
      setSyncState("synced");
    } catch {
      setSyncState("offline");
    }
  }, []);

  const addTransaction = useCallback(
    (input: Omit<Transaction, "id" | "createdAt">) => {
      if (!data) return;
      const newTx: Transaction = {
        ...input,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      void persist({
        ...data,
        transactions: [newTx, ...data.transactions],
      });
    },
    [data, persist]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      if (!data) return;
      void persist({
        ...data,
        transactions: data.transactions.filter((t) => t.id !== id),
      });
    },
    [data, persist]
  );

  const addTrip = useCallback(
    (input: Omit<Trip, "id" | "createdAt">) => {
      if (!data) return;
      const newTrip: Trip = {
        ...input,
        id: `trip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      void persist({
        ...data,
        trips: [newTrip, ...data.trips],
      });
    },
    [data, persist]
  );

  const toggleTripStatus = useCallback(
    (id: string) => {
      if (!data) return;
      void persist({
        ...data,
        trips: data.trips.map((t) =>
          t.id === id
            ? { ...t, status: t.status === "active" ? "completed" : "active" }
            : t
        ),
      });
    },
    [data, persist]
  );

  const deleteTrip = useCallback(
    (id: string) => {
      if (!data) return;
      void persist({
        ...data,
        trips: data.trips.filter((t) => t.id !== id),
        transactions: data.transactions.map((tx) =>
          tx.tripId === id ? { ...tx, tripId: undefined } : tx
        ),
      });
    },
    [data, persist]
  );

  const upsertBudget = useCallback(
    (category: string, monthlyLimit: number) => {
      if (!data) return;
      const existing = data.budgets.find((b) => b.category === category);
      const nextBudgets: Budget[] = existing
        ? data.budgets.map((b) =>
            b.category === category ? { ...b, monthlyLimit } : b
          )
        : [
            ...data.budgets,
            {
              id: `b-${Date.now()}`,
              category,
              monthlyLimit,
            },
          ];
      void persist({
        ...data,
        budgets: nextBudgets,
      });
    },
    [data, persist]
  );

  const deleteBudget = useCallback(
    (id: string) => {
      if (!data) return;
      void persist({
        ...data,
        budgets: data.budgets.filter((b) => b.id !== id),
      });
    },
    [data, persist]
  );

  const addAccount = useCallback(
    (input: Omit<BankAccount, "id" | "createdAt">) => {
      if (!data) return;
      const newAcc: BankAccount = {
        ...input,
        id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      void persist({
        ...data,
        accounts: [newAcc, ...(data.accounts ?? [])],
      });
    },
    [data, persist]
  );

  const updateAccount = useCallback(
    (id: string, updates: Omit<BankAccount, "id" | "createdAt">) => {
      if (!data) return;
      void persist({
        ...data,
        accounts: (data.accounts ?? []).map((a) =>
          a.id === id ? { ...a, ...updates } : a
        ),
      });
    },
    [data, persist]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      if (!data) return;
      void persist({
        ...data,
        accounts: (data.accounts ?? []).filter((a) => a.id !== id),
        transactions: data.transactions.map((tx) =>
          tx.accountId === id ? { ...tx, accountId: undefined } : tx
        ),
      });
    },
    [data, persist]
  );

  const addCard = useCallback(
    (input: Omit<CreditCard, "id" | "createdAt">) => {
      if (!data) return;
      const newCard: CreditCard = {
        ...input,
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      void persist({
        ...data,
        cards: [newCard, ...(data.cards ?? [])],
      });
    },
    [data, persist]
  );

  const updateCard = useCallback(
    (id: string, updates: Omit<CreditCard, "id" | "createdAt">) => {
      if (!data) return;
      void persist({
        ...data,
        cards: (data.cards ?? []).map((c) =>
          c.id === id ? { ...c, ...updates } : c
        ),
      });
    },
    [data, persist]
  );

  const deleteCard = useCallback(
    (id: string) => {
      if (!data) return;
      void persist({
        ...data,
        cards: (data.cards ?? []).filter((c) => c.id !== id),
        transactions: data.transactions.map((tx) =>
          tx.cardId === id ? { ...tx, cardId: undefined } : tx
        ),
      });
    },
    [data, persist]
  );

  const payCardBill = useCallback(
    (card: CreditCard, amount: number, accountId?: string) => {
      if (!data || amount <= 0) return;
      const todayKey = getTodayKey();
      const monthKey = todayKey.slice(0, 7);

      const newTx: Transaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: "expense",
        amount,
        title: `${card.name} Bill Payment`,
        category: "Bills & Utilities",
        date: todayKey,
        accountId: accountId || undefined,
        cardId: card.id,
        isCardPayment: true,
        createdAt: new Date().toISOString(),
      };

      const nextCards = (data.cards ?? []).map((c) => {
        if (c.id !== card.id || !c.currentBill) return c;
        return {
          ...c,
          currentBill: {
            ...c.currentBill,
            paidAmount: c.currentBill.paidAmount + amount,
          },
        };
      });

      // Automatically cover active EMIs linked to this card for this month
      const nextEmis = (data.emis ?? []).map((emi) => {
        if (
          emi.cardId === card.id &&
          emi.paidMonths < emi.totalMonths &&
          emi.lastPaidMonth !== monthKey
        ) {
          return {
            ...emi,
            paidMonths: emi.paidMonths + 1,
            lastPaidDate: todayKey,
            lastPaidMonth: monthKey,
          };
        }
        return emi;
      });

      void persist({
        ...data,
        cards: nextCards,
        emis: nextEmis,
        transactions: [newTx, ...data.transactions],
      });
    },
    [data, persist]
  );

  const generateCardBill = useCallback(
    (cardId: string, billAmount: number) => {
      if (!data || billAmount < 0) return;
      const todayKey = getTodayKey();
      const monthKey = todayKey.slice(0, 7);
      void persist({
        ...data,
        cards: (data.cards ?? []).map((c) =>
          c.id === cardId
            ? {
                ...c,
                currentBill: {
                  amount: billAmount,
                  paidAmount: 0,
                  generatedDate: todayKey,
                  monthKey,
                },
              }
            : c
        ),
      });
    },
    [data, persist]
  );

  const addEmi = useCallback(
    (input: Omit<EmiPlan, "id" | "createdAt">) => {
      if (!data) return;
      const newEmi: EmiPlan = {
        ...input,
        id: `emi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      void persist({
        ...data,
        emis: [newEmi, ...(data.emis ?? [])],
      });
    },
    [data, persist]
  );

  const updateEmi = useCallback(
    (id: string, updates: Omit<EmiPlan, "id" | "createdAt">) => {
      if (!data) return;
      void persist({
        ...data,
        emis: (data.emis ?? []).map((e) =>
          e.id === id ? { ...e, ...updates } : e
        ),
      });
    },
    [data, persist]
  );

  const payNextEmi = useCallback(
    (emi: EmiPlan) => {
      if (!data || emi.paidMonths >= emi.totalMonths) return;
      const nextPaid = emi.paidMonths + 1;
      const newTx: Transaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: "expense",
        amount: emi.monthlyAmount,
        title: `${emi.title} (${nextPaid}/${emi.totalMonths})`,
        category: "Bills & Utilities",
        date: getTodayKey(),
        emiId: emi.id,
        cardId: emi.cardId,
        isEmiInstallment: true,
        createdAt: new Date().toISOString(),
      };
      void persist({
        ...data,
        emis: (data.emis ?? []).map((item) =>
          item.id === emi.id ? { ...item, paidMonths: nextPaid } : item
        ),
        transactions: [newTx, ...data.transactions],
      });
    },
    [data, persist]
  );

  const deleteEmi = useCallback(
    (id: string) => {
      if (!data) return;
      void persist({
        ...data,
        emis: (data.emis ?? []).filter((e) => e.id !== id),
      });
    },
    [data, persist]
  );

  const convertTxToEmi = useCallback(
    (
      tx: Transaction,
      params: { totalMonths: number; monthlyAmount: number }
    ) => {
      if (!data || params.totalMonths <= 0 || params.monthlyAmount <= 0) return;
      const emiId = `emi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newEmi: EmiPlan = {
        id: emiId,
        title: tx.title,
        cardId: tx.cardId,
        totalAmount: params.monthlyAmount * params.totalMonths,
        monthlyAmount: params.monthlyAmount,
        totalMonths: params.totalMonths,
        paidMonths: 0,
        startDate: tx.date,
        sourceTransactionId: tx.id,
        createdAt: new Date().toISOString(),
      };
      void persist({
        ...data,
        emis: [newEmi, ...(data.emis ?? [])],
        transactions: data.transactions.map((item) =>
          item.id === tx.id ? { ...item, emiId } : item
        ),
      });
    },
    [data, persist]
  );

  const addFixedExpense = useCallback(
    (input: Omit<FixedExpense, "id" | "createdAt">) => {
      if (!data) return;
      const item: FixedExpense = {
        ...input,
        id: `fix-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      void persist({
        ...data,
        fixedExpenses: [item, ...(data.fixedExpenses ?? [])],
      });
    },
    [data, persist]
  );

  const updateFixedExpense = useCallback(
    (id: string, updates: Omit<FixedExpense, "id" | "createdAt">) => {
      if (!data) return;
      void persist({
        ...data,
        fixedExpenses: (data.fixedExpenses ?? []).map((f) =>
          f.id === id ? { ...f, ...updates } : f
        ),
      });
    },
    [data, persist]
  );

  const deleteFixedExpense = useCallback(
    (id: string) => {
      if (!data) return;
      void persist({
        ...data,
        fixedExpenses: (data.fixedExpenses ?? []).filter((f) => f.id !== id),
      });
    },
    [data, persist]
  );

  const payFixedExpense = useCallback(
    (fixed: FixedExpense) => {
      if (!data) return;
      const todayKey = getTodayKey();
      const monthKey = todayKey.slice(0, 7);
      if (fixed.lastPaidMonth === monthKey) return;

      const newTx: Transaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: "expense",
        amount: fixed.amount,
        title: fixed.title,
        category: "Bills & Utilities",
        date: todayKey,
        accountId: fixed.accountId || undefined,
        note: `Fixed · ${fixed.category}`,
        createdAt: new Date().toISOString(),
      };

      void persist({
        ...data,
        fixedExpenses: (data.fixedExpenses ?? []).map((f) =>
          f.id === fixed.id
            ? { ...f, lastPaidMonth: monthKey, lastPaidDate: todayKey }
            : f
        ),
        transactions: [newTx, ...data.transactions],
      });
    },
    [data, persist]
  );

  const setCurrency = useCallback(
    (currency: CurrencyCode) => {
      if (!data) return;
      void persist({ ...data, currency });
    },
    [data, persist]
  );

  const importJsonData = useCallback(
    async (rawJson: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const parsed = JSON.parse(rawJson) as CoinzData;
        if (
          !parsed ||
          !Array.isArray(parsed.transactions) ||
          !Array.isArray(parsed.trips) ||
          !Array.isArray(parsed.budgets)
        ) {
          return { ok: false, error: "Invalid Coinz JSON format." };
        }
        await persist(parsed);
        return { ok: true };
      } catch {
        return { ok: false, error: "Could not parse JSON file." };
      }
    },
    [persist]
  );

  const clearAllData = useCallback(() => {
    const currency = data?.currency ?? "INR";
    void persist(createEmptyData(currency));
  }, [data?.currency, persist]);

  const loadSampleData = useCallback(() => {
    void persist(createStarterData());
  }, [persist]);

  return {
    data,
    syncState,
    addTransaction,
    deleteTransaction,
    addTrip,
    toggleTripStatus,
    deleteTrip,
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
    payNextEmi,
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
  };
}
