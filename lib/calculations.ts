import {
  CURRENCY_CONFIG,
  type BankAccount,
  type Budget,
  type CreditCard,
  type CurrencyCode,
  type EmiPlan,
  type PeriodMode,
  type Transaction,
  type Trip,
} from "./types";

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options?: { compact?: boolean; signed?: boolean }
): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const abs = Math.abs(amount);
  let formatted: string;

  if (options?.compact && abs >= 1000) {
    formatted = new Intl.NumberFormat(cfg.locale, {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(abs);
  } else {
    formatted = new Intl.NumberFormat(cfg.locale, {
      style: "currency",
      currency,
      maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
    }).format(abs);
  }

  if (options?.signed) {
    if (amount > 0) return `+${formatted}`;
    if (amount < 0) return `-${formatted}`;
  } else if (amount < 0) {
    return `-${formatted}`;
  }
  return formatted;
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function shiftPeriodKey(
  anchorDate: string,
  mode: PeriodMode,
  delta: number
): string {
  const [y, m, d] = anchorDate.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);

  if (mode === "day") {
    dt.setDate(dt.getDate() + delta);
  } else if (mode === "month") {
    dt.setDate(1);
    dt.setMonth(dt.getMonth() + delta);
  } else {
    dt.setDate(1);
    dt.setFullYear(dt.getFullYear() + delta);
  }

  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
    dt.getDate()
  ).padStart(2, "0")}`;
}

export function formatPeriodLabel(anchorDate: string, mode: PeriodMode): string {
  const [y, m, d] = anchorDate.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const today = getTodayKey();

  if (mode === "day") {
    if (anchorDate === today) return "Today";
    return dt.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }
  if (mode === "month") {
    return dt.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }
  return String(y);
}

export function filterTransactionsByPeriod(
  transactions: Transaction[],
  anchorDate: string,
  mode: PeriodMode
): Transaction[] {
  const prefix =
    mode === "day"
      ? anchorDate
      : mode === "month"
      ? anchorDate.slice(0, 7)
      : anchorDate.slice(0, 4);

  return transactions
    .filter((tx) => tx.date.startsWith(prefix))
    .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
}

export interface FlowSummary {
  income: number;
  expense: number;
  net: number;
  savingsRate: number;
  count: number;
}

export function summarizeFlow(transactions: Transaction[]): FlowSummary {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.type === "income") income += tx.amount;
    else expense += tx.amount;
  }
  const net = income - expense;
  const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;
  return {
    income,
    expense,
    net,
    savingsRate,
    count: transactions.length,
  };
}

export interface FlowBarPoint {
  key: string;
  label: string;
  income: number;
  expense: number;
  net: number;
}

export function buildPeriodSeries(
  transactions: Transaction[],
  anchorDate: string,
  mode: PeriodMode
): FlowBarPoint[] {
  if (mode === "day") {
    // Last 7 days ending on anchorDate
    const points: FlowBarPoint[] = [];
    for (let i = -6; i <= 0; i++) {
      const key = shiftPeriodKey(anchorDate, "day", i);
      const [y, m, d] = key.split("-").map(Number);
      const dt = new Date(y, m - 1, d);
      const dayTxs = transactions.filter((t) => t.date === key);
      const sum = summarizeFlow(dayTxs);
      points.push({
        key,
        label: dt.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2),
        income: sum.income,
        expense: sum.expense,
        net: sum.net,
      });
    }
    return points;
  }

  if (mode === "month") {
    // Group into days of the month (all days up to daysInMonth)
    const [y, m] = anchorDate.split("-").map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const prefix = anchorDate.slice(0, 7);
    const monthTxs = transactions.filter((t) => t.date.startsWith(prefix));
    const points: FlowBarPoint[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${prefix}-${String(day).padStart(2, "0")}`;
      const dayTxs = monthTxs.filter((t) => t.date === key);
      const sum = summarizeFlow(dayTxs);
      points.push({
        key,
        label: String(day),
        income: sum.income,
        expense: sum.expense,
        net: sum.net,
      });
    }
    return points;
  }

  // Year mode: 12 months
  const yearPrefix = anchorDate.slice(0, 4);
  const monthNames = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  return monthNames.map((label, idx) => {
    const mKey = `${yearPrefix}-${String(idx + 1).padStart(2, "0")}`;
    const mTxs = transactions.filter((t) => t.date.startsWith(mKey));
    const sum = summarizeFlow(mTxs);
    return {
      key: mKey,
      label,
      income: sum.income,
      expense: sum.expense,
      net: sum.net,
    };
  });
}

export interface CategorySlice {
  category: string;
  amount: number;
  percent: number;
  color: string;
}

const SLICE_COLORS = [
  "#111214",
  "#0D9488",
  "#E11D48",
  "#D97706",
  "#2563EB",
  "#7C3AED",
  "#65A30D",
  "#6B7280",
];

export function buildCategoryBreakdown(
  transactions: Transaction[],
  type: "expense" | "income"
): CategorySlice[] {
  const totals = new Map<string, number>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== type) continue;
    totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amount);
    grandTotal += tx.amount;
  }

  return Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount], idx) => ({
      category,
      amount,
      percent: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
    }));
}

export interface TripStats {
  trip: Trip;
  spent: number;
  remaining: number;
  percentUsed: number;
  transactions: Transaction[];
}

export function computeTripStats(
  trips: Trip[],
  transactions: Transaction[]
): TripStats[] {
  return trips
    .slice()
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
    .map((trip) => {
      const tripTxs = transactions
        .filter((t) => t.tripId === trip.id && t.type === "expense")
        .sort((a, b) => b.date.localeCompare(a.date));
      const spent = tripTxs.reduce((acc, t) => acc + t.amount, 0);
      const remaining = trip.budget - spent;
      const percentUsed =
        trip.budget > 0 ? Math.min(999, Math.round((spent / trip.budget) * 100)) : 0;
      return {
        trip,
        spent,
        remaining,
        percentUsed,
        transactions: tripTxs,
      };
    });
}

export interface BudgetStatus {
  budget: Budget;
  spent: number;
  remaining: number;
  percent: number;
  overBudget: boolean;
}

export function computeBudgetStatuses(
  budgets: Budget[],
  transactions: Transaction[],
  monthKey: string // YYYY-MM
): BudgetStatus[] {
  const monthExpenses = transactions.filter(
    (t) => t.type === "expense" && t.date.startsWith(monthKey)
  );
  const totalMonthExpense = monthExpenses.reduce((acc, t) => acc + t.amount, 0);

  return budgets.map((budget) => {
    const spent =
      budget.category === "Overall Monthly"
        ? totalMonthExpense
        : monthExpenses
            .filter((t) => t.category === budget.category)
            .reduce((acc, t) => acc + t.amount, 0);

    const remaining = budget.monthlyLimit - spent;
    const percent =
      budget.monthlyLimit > 0
        ? Math.round((spent / budget.monthlyLimit) * 100)
        : 0;

    return {
      budget,
      spent,
      remaining,
      percent,
      overBudget: spent > budget.monthlyLimit,
    };
  });
}

export interface CardBillStatus {
  state: "all_paid" | "due_soon" | "overdue" | "upcoming_bill";
  badgeText: string;
  subText: string;
}

export interface CardStats {
  card: CreditCard;
  used: number;
  available: number;
  utilizationPercent: number;
  effectiveLimit: number;
  sharedPoolUsed?: number;
  lastPaidDate: string | null;
  billStatus: CardBillStatus;
  transactions: Transaction[];
}

function clampedDate(year: number, monthIndex: number, day: number): Date {
  const normalized = new Date(year, monthIndex, 1);
  const maxDay = new Date(
    normalized.getFullYear(),
    normalized.getMonth() + 1,
    0
  ).getDate();
  return new Date(
    normalized.getFullYear(),
    normalized.getMonth(),
    Math.min(day, maxDay)
  );
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function diffDays(from: Date, to: Date): number {
  const msPerDay = 86_400_000;
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime();
  return Math.round((b - a) / msPerDay);
}

function computeCardBillStatus(
  card: CreditCard,
  used: number,
  cardTxs: Transaction[],
  todayKey: string
): CardBillStatus {
  const [y, m, d] = todayKey.split("-").map(Number);
  const today = new Date(y, (m || 1) - 1, d || 1);

  const thisMonthBill = clampedDate(today.getFullYear(), today.getMonth(), card.billingDay);
  const lastBillDate =
    today >= thisMonthBill
      ? thisMonthBill
      : clampedDate(today.getFullYear(), today.getMonth() - 1, card.billingDay);
  const nextBillDate =
    today >= thisMonthBill
      ? clampedDate(today.getFullYear(), today.getMonth() + 1, card.billingDay)
      : thisMonthBill;

  const dueDate =
    card.dueDay > card.billingDay
      ? clampedDate(lastBillDate.getFullYear(), lastBillDate.getMonth(), card.dueDay)
      : clampedDate(lastBillDate.getFullYear(), lastBillDate.getMonth() + 1, card.dueDay);

  const lastBillKey = toIsoDate(lastBillDate);
  const paidSinceLastBill = cardTxs.some(
    (t) => t.isCardPayment && t.date >= lastBillKey
  );
  const currentBillRemaining = card.currentBill
    ? Math.max(0, card.currentBill.amount - card.currentBill.paidAmount)
    : null;
  const isBillPaid =
    currentBillRemaining !== null
      ? currentBillRemaining <= 0
      : used <= 0 || paidSinceLastBill;

  const daysUntilDue = diffDays(today, dueDate);
  const daysUntilNextBill = diffDays(today, nextBillDate);

  // Payment window: between bill generation date and due date
  if (today >= lastBillDate && today <= dueDate) {
    if (isBillPaid) {
      return {
        state: "all_paid",
        badgeText: "All paid",
        subText: `Next bill ${formatShortDate(nextBillDate)} (${daysUntilNextBill}d)`,
      };
    }

    if (daysUntilDue === 0) {
      return {
        state: "due_soon",
        badgeText: "Due today",
        subText: `Next bill ${formatShortDate(nextBillDate)}`,
      };
    }

    return {
      state: "due_soon",
      badgeText: `${daysUntilDue} ${daysUntilDue === 1 ? "day" : "days"} to pay`,
      subText: `Due ${formatShortDate(dueDate)}`,
    };
  }

  // Waiting for next bill to generate
  return {
    state: "upcoming_bill",
    badgeText:
      daysUntilNextBill === 0
        ? "Bill today"
        : `Bill in ${daysUntilNextBill} ${daysUntilNextBill === 1 ? "day" : "days"}`,
    subText: `Next bill ${formatShortDate(nextBillDate)} · Due day ${card.dueDay}`,
  };
}

export interface SharedLimitPool {
  groupName: string;
  limit: number;
  used: number;
  available: number;
  utilizationPercent: number;
  cardNames: string[];
}

export function computeCardStats(
  cards: CreditCard[],
  transactions: Transaction[],
  todayKey: string = getTodayKey()
): { cardStats: CardStats[]; sharedPools: SharedLimitPool[]; totalLimit: number; totalUsed: number } {
  const baseStats = cards.map((card) => {
    const cardTxs = transactions
      .filter((t) => t.cardId === card.id)
      .sort((a, b) => b.date.localeCompare(a.date));

    const charges = cardTxs
      .filter((t) => t.type === "expense" && !t.isCardPayment && !t.isEmiInstallment)
      .reduce((acc, t) => acc + t.amount, 0);

    const payments = cardTxs
      .filter((t) => t.isCardPayment)
      .reduce((acc, t) => acc + t.amount, 0);

    const used = Math.max(0, (card.initialUsed ?? 0) + charges - payments);
    return { card, used, transactions: cardTxs };
  });

  // Group shared-limit cards (case-insensitive trimmed group name)
  const poolsMap = new Map<string, { displayName: string; items: typeof baseStats }>();
  for (const item of baseStats) {
    const rawGroup = item.card.sharedLimitGroup?.trim();
    if (!rawGroup) continue;
    const key = rawGroup.toLowerCase();
    const existing = poolsMap.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      poolsMap.set(key, { displayName: rawGroup, items: [item] });
    }
  }

  const sharedPools: SharedLimitPool[] = [];
  const poolLookup = new Map<string, SharedLimitPool>();

  for (const [key, { displayName, items }] of poolsMap.entries()) {
    const limit = Math.max(...items.map((i) => i.card.creditLimit));
    const used = items.reduce((s, i) => s + i.used, 0);
    const available = limit - used;
    const utilizationPercent = limit > 0 ? Math.round((used / limit) * 100) : 0;
    const pool: SharedLimitPool = {
      groupName: displayName,
      limit,
      used,
      available,
      utilizationPercent,
      cardNames: items.map((i) => i.card.name),
    };
    sharedPools.push(pool);
    poolLookup.set(key, pool);
  }

  const cardStats: CardStats[] = baseStats.map(({ card, used, transactions: cardTxs }) => {
    const groupKey = card.sharedLimitGroup?.trim().toLowerCase();
    const pool = groupKey ? poolLookup.get(groupKey) : undefined;
    const effectiveLimit = pool ? pool.limit : card.creditLimit;
    const available = pool ? pool.available : card.creditLimit - used;
    const utilizationPercent =
      effectiveLimit > 0
        ? Math.round(((pool ? pool.used : used) / effectiveLimit) * 100)
        : 0;
    const lastPaidDate =
      cardTxs.find((t) => t.isCardPayment)?.date ?? null;
    const billStatus = computeCardBillStatus(card, used, cardTxs, todayKey);

    return {
      card,
      used,
      available,
      utilizationPercent,
      effectiveLimit,
      sharedPoolUsed: pool?.used,
      lastPaidDate,
      billStatus,
      transactions: cardTxs,
    };
  });

  // Total limit counts each shared pool once + standalone cards
  const standaloneLimit = baseStats
    .filter((i) => !i.card.sharedLimitGroup?.trim())
    .reduce((s, i) => s + i.card.creditLimit, 0);
  const pooledLimit = sharedPools.reduce((s, p) => s + p.limit, 0);
  const totalLimit = standaloneLimit + pooledLimit;
  const totalUsed = baseStats.reduce((s, i) => s + i.used, 0);

  return { cardStats, sharedPools, totalLimit, totalUsed };
}

export interface EmiStats {
  emi: EmiPlan;
  paidAmount: number;
  remainingMonths: number;
  remainingAmount: number;
  progressPercent: number;
  isCompleted: boolean;
  lastPaidDate: string | null;
}

export function computeEmiStats(
  emis: EmiPlan[],
  transactions: Transaction[] = []
): EmiStats[] {
  return emis.map((emi) => {
    const remainingMonths = Math.max(0, emi.totalMonths - emi.paidMonths);
    const paidAmount = emi.paidMonths * emi.monthlyAmount;
    const remainingAmount = remainingMonths * emi.monthlyAmount;
    const progressPercent =
      emi.totalMonths > 0
        ? Math.min(100, Math.round((emi.paidMonths / emi.totalMonths) * 100))
        : 0;
    const txLastPaid =
      transactions
        .filter((t) => t.emiId === emi.id && t.isEmiInstallment)
        .sort((a, b) => b.date.localeCompare(a.date))[0]?.date ?? null;
    const lastPaidDate = emi.lastPaidDate ?? txLastPaid;

    return {
      emi,
      paidAmount,
      remainingMonths,
      remainingAmount,
      progressPercent,
      isCompleted: remainingMonths === 0,
      lastPaidDate,
    };
  });
}

export interface AccountStats {
  account: BankAccount;
  balance: number;
  totalIn: number;
  totalOut: number;
}

export function computeAccountStats(
  accounts: BankAccount[],
  transactions: Transaction[]
): { accountStats: AccountStats[]; totalBalance: number } {
  const accountStats = accounts.map((account) => {
    const accTxs = transactions.filter((t) => t.accountId === account.id);
    const totalIn = accTxs
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + t.amount, 0);
    const totalOut = accTxs
      .filter((t) => t.type === "expense" && (!t.cardId || t.isCardPayment))
      .reduce((s, t) => s + t.amount, 0);
    const balance = account.openingBalance + totalIn - totalOut;
    return { account, balance, totalIn, totalOut };
  });

  const totalBalance = accountStats.reduce((s, a) => s + a.balance, 0);
  return { accountStats, totalBalance };
}
