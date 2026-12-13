"use client";

import { useState } from "react";
import { computeTripStats, formatMoney, getTodayKey } from "@/lib/calculations";
import type { CurrencyCode, Transaction, Trip } from "@/lib/types";

interface TripsViewProps {
  trips: Trip[];
  transactions: Transaction[];
  currency: CurrencyCode;
  onAddTrip: (trip: Omit<Trip, "id" | "createdAt">) => void;
  onToggleTripStatus: (id: string) => void;
  onDeleteTrip: (id: string) => void;
  onLogTripExpense: (tripId: string) => void;
}

export function TripsView({
  trips,
  transactions,
  currency,
  onAddTrip,
  onToggleTripStatus,
  onDeleteTrip,
  onLogTripExpense,
}: TripsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [budget, setBudget] = useState("");
  const [startDate, setStartDate] = useState("");

  const stats = computeTripStats(trips, transactions);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const numericBudget = parseFloat(budget);
    if (!name.trim() || !Number.isFinite(numericBudget) || numericBudget <= 0) {
      return;
    }
    onAddTrip({
      name: name.trim(),
      destination: destination.trim() || undefined,
      budget: numericBudget,
      startDate: startDate || getTodayKey(),
      status: "active",
    });
    setName("");
    setDestination("");
    setBudget("");
    setShowForm(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#111214]">Trip Money</h2>
          <p className="text-xs text-[#6B7280]">
            Track travel budgets &amp; trip usages separately
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="px-3.5 py-2 rounded-full bg-[#111214] text-white text-xs font-semibold"
        >
          {showForm ? "Close" : "+ New Trip"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3"
        >
          <input
            type="text"
            required
            placeholder="Trip name (e.g. Goa 2027)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              placeholder="Destination"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm outline-none focus:border-[#111214]"
            />
            <input
              type="number"
              inputMode="decimal"
              required
              min="1"
              placeholder="Budget"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#111214]"
            />
          </div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E0] px-3 py-2.5 text-xs tabular-nums outline-none focus:border-[#111214]"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#111214] text-white text-xs font-semibold"
          >
            Create Trip
          </button>
        </form>
      )}

      {stats.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-8 text-center">
          <p className="text-sm font-medium text-[#111214]">No trips tracked yet</p>
          <p className="text-xs text-[#6B7280] mt-1">
            Create a trip to set a travel budget and log every rupee spent.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {stats.map(({ trip, spent, remaining, percentUsed, transactions: tripTxs }) => {
            const isOver = remaining < 0;
            const isExpanded = expandedId === trip.id;

            return (
              <div
                key={trip.id}
                className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#111214]">
                        {trip.name}
                      </h3>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          trip.status === "active"
                            ? "bg-[#ECFDF5] text-[#0D9488]"
                            : "bg-[#F3F4F6] text-[#6B7280]"
                        }`}
                      >
                        {trip.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {trip.destination ? `${trip.destination} · ` : ""}
                      {trip.startDate}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLogTripExpense(trip.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-[#F6F6F3] text-[#111214] text-xs font-semibold shrink-0"
                  >
                    + Spend
                  </button>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex items-baseline justify-between text-xs mb-1.5 tabular-nums">
                    <span className="font-semibold text-[#111214]">
                      {formatMoney(spent, currency)} spent
                    </span>
                    <span
                      className={
                        isOver ? "text-[#E11D48] font-semibold" : "text-[#6B7280]"
                      }
                    >
                      {isOver
                        ? `${formatMoney(Math.abs(remaining), currency)} over`
                        : `${formatMoney(remaining, currency)} left`}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F1F1EC] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isOver
                          ? "bg-[#E11D48]"
                          : percentUsed > 80
                          ? "bg-[#D97706]"
                          : "bg-[#111214]"
                      }`}
                      style={{ width: `${Math.min(100, percentUsed)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#6B7280] tabular-nums">
                    <span>Budget: {formatMoney(trip.budget, currency)}</span>
                    <span>{percentUsed}% used</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-[#F1F1EC] text-xs">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : trip.id)}
                    className="font-medium text-[#111214]"
                  >
                    {isExpanded ? "Hide" : "View"} usages ({tripTxs.length})
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleTripStatus(trip.id)}
                      className="text-[#6B7280]"
                    >
                      Mark {trip.status === "active" ? "completed" : "active"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTrip(trip.id)}
                      className="text-[#E11D48]"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="pt-2 space-y-1.5">
                    {tripTxs.length === 0 ? (
                      <p className="text-xs text-[#9CA3AF]">No expenses logged for this trip yet.</p>
                    ) : (
                      tripTxs.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between text-xs py-1 border-b border-[#F6F6F3] last:border-0"
                        >
                          <span className="text-[#4B5563]">
                            {tx.title}{" "}
                            <span className="text-[#9CA3AF]">· {tx.date}</span>
                          </span>
                          <span className="font-semibold text-[#111214] tabular-nums">
                            {formatMoney(tx.amount, currency)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
