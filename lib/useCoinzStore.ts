"use client";

import { useCallback, useEffect, useState } from "react";
import { createEmptyData, createStarterData } from "./seed";
import type { Budget, CoinzData, CurrencyCode, Transaction, Trip } from "./types";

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
    setCurrency,
    importJsonData,
    clearAllData,
    loadSampleData,
  };
}
