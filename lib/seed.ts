import type { CoinzData } from "./types";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function daysAgoKey(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toDateKey(d);
}

function monthDayKey(monthsAgo: number, day: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, maxDay));
  return toDateKey(d);
}

export function createEmptyData(currency: CoinzData["currency"] = "INR"): CoinzData {
  return {
    version: 1,
    currency,
    updatedAt: new Date().toISOString(),
    transactions: [],
    trips: [],
    budgets: [],
    accounts: [],
    cards: [],
    emis: [],
    fixedExpenses: [],
  };
}

export function createStarterData(): CoinzData {
  const nowIso = new Date().toISOString();
  const tripId = "trip-weekend-getaway";
  const cardId = "card-primary";

  return {
    version: 1,
    currency: "INR",
    updatedAt: nowIso,
    accounts: [
      {
        id: "acc-primary",
        name: "HDFC Savings",
        last4: "3104",
        openingBalance: 45000,
        createdAt: nowIso,
      },
    ],
    fixedExpenses: [],
    cards: [
      {
        id: cardId,
        name: "HDFC Regalia",
        last4: "4821",
        creditLimit: 150000,
        billingDay: 15,
        dueDay: 5,
        initialUsed: 14500,
        createdAt: nowIso,
      },
    ],
    emis: [
      {
        id: "emi-laptop",
        title: "MacBook Pro EMI",
        cardId,
        totalAmount: 96000,
        monthlyAmount: 8000,
        totalMonths: 12,
        paidMonths: 4,
        startDate: monthDayKey(4, 5),
        createdAt: nowIso,
      },
    ],
    trips: [
      {
        id: tripId,
        name: "Coorg Weekend",
        destination: "Coorg, KA",
        budget: 18000,
        startDate: daysAgoKey(5),
        endDate: daysAgoKey(3),
        status: "active",
        notes: "Coffee estate stay, fuel & food",
        createdAt: nowIso,
      },
    ],
    budgets: [
      { id: "b-overall", category: "Overall Monthly", monthlyLimit: 45000 },
      { id: "b-food", category: "Food & Dining", monthlyLimit: 9000 },
      { id: "b-groceries", category: "Groceries", monthlyLimit: 6500 },
      { id: "b-transport", category: "Transport", monthlyLimit: 5000 },
      { id: "b-shopping", category: "Shopping", monthlyLimit: 7000 },
    ],
    transactions: [
      {
        id: "tx-1",
        type: "income",
        amount: 85000,
        title: "Monthly Salary",
        category: "Salary",
        date: monthDayKey(0, 1),
        note: "Primary salary credit",
        createdAt: nowIso,
      },
      {
        id: "tx-2",
        type: "income",
        amount: 12500,
        title: "UI Consulting",
        category: "Freelance",
        date: daysAgoKey(6),
        note: "Landing page sprint",
        createdAt: nowIso,
      },
      {
        id: "tx-3",
        type: "expense",
        amount: 18000,
        title: "Apartment Rent",
        category: "Rent & Housing",
        date: monthDayKey(0, 2),
        createdAt: nowIso,
      },
      {
        id: "tx-4",
        type: "expense",
        amount: 2450,
        title: "Weekly Groceries",
        category: "Groceries",
        date: daysAgoKey(2),
        createdAt: nowIso,
      },
      {
        id: "tx-5",
        type: "expense",
        amount: 640,
        title: "Lunch & Coffee",
        category: "Food & Dining",
        date: daysAgoKey(0),
        createdAt: nowIso,
      },
      {
        id: "tx-6",
        type: "expense",
        amount: 320,
        title: "Metro & Auto",
        category: "Transport",
        date: daysAgoKey(0),
        createdAt: nowIso,
      },
      {
        id: "tx-7",
        type: "expense",
        amount: 6800,
        title: "Homestay Booking",
        category: "Travel",
        date: daysAgoKey(5),
        tripId,
        createdAt: nowIso,
      },
      {
        id: "tx-8",
        type: "expense",
        amount: 2900,
        title: "Fuel & Tolls",
        category: "Transport",
        date: daysAgoKey(4),
        tripId,
        createdAt: nowIso,
      },
      {
        id: "tx-9",
        type: "expense",
        amount: 2150,
        title: "Estate Dinner",
        category: "Food & Dining",
        date: daysAgoKey(4),
        tripId,
        createdAt: nowIso,
      },
      {
        id: "tx-10",
        type: "income",
        amount: 85000,
        title: "Monthly Salary",
        category: "Salary",
        date: monthDayKey(1, 1),
        createdAt: nowIso,
      },
      {
        id: "tx-11",
        type: "expense",
        amount: 34200,
        title: "Last Month Living & Bills",
        category: "Bills & Utilities",
        date: monthDayKey(1, 12),
        createdAt: nowIso,
      },
      {
        id: "tx-12",
        type: "income",
        amount: 82000,
        title: "Monthly Salary",
        category: "Salary",
        date: monthDayKey(2, 1),
        createdAt: nowIso,
      },
      {
        id: "tx-13",
        type: "expense",
        amount: 29800,
        title: "Monthly Expenses",
        category: "Rent & Housing",
        date: monthDayKey(2, 10),
        createdAt: nowIso,
      },
    ],
  };
}
