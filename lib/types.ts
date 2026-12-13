export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "AED" | "JPY";

export type TransactionType = "income" | "expense";

export type PeriodMode = "day" | "month" | "year";

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Business",
  "Investment",
  "Gift",
  "Refund",
  "Other Income",
] as const;

export const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Groceries",
  "Transport",
  "Shopping",
  "Bills & Utilities",
  "Rent & Housing",
  "Health",
  "Entertainment",
  "Travel",
  "Other",
] as const;

export const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; locale: string; label: string }
> = {
  INR: { symbol: "₹", locale: "en-IN", label: "Indian Rupee (₹)" },
  USD: { symbol: "$", locale: "en-US", label: "US Dollar ($)" },
  EUR: { symbol: "€", locale: "en-IE", label: "Euro (€)" },
  GBP: { symbol: "£", locale: "en-GB", label: "British Pound (£)" },
  AED: { symbol: "AED", locale: "en-AE", label: "UAE Dirham (AED)" },
  JPY: { symbol: "¥", locale: "ja-JP", label: "Japanese Yen (¥)" },
};

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  title: string;
  category: string;
  date: string; // YYYY-MM-DD
  tripId?: string;
  accountId?: string;
  cardId?: string;
  isCardPayment?: boolean;
  emiId?: string;
  isEmiInstallment?: boolean;
  note?: string;
  createdAt: string;
}

export interface BankAccount {
  id: string;
  name: string;
  last4?: string;
  openingBalance: number;
  createdAt: string;
}

export interface CardCurrentBill {
  amount: number;
  paidAmount: number;
  generatedDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
}

export interface CreditCard {
  id: string;
  name: string;
  last4?: string;
  creditLimit: number;
  sharedLimitGroup?: string;
  billingDay: number;
  dueDay: number;
  initialUsed?: number;
  currentBill?: CardCurrentBill;
  createdAt: string;
}

export interface EmiPlan {
  id: string;
  title: string;
  cardId?: string;
  totalAmount: number;
  monthlyAmount: number;
  totalMonths: number;
  paidMonths: number;
  startDate: string; // YYYY-MM-DD
  lastPaidDate?: string; // YYYY-MM-DD
  lastPaidMonth?: string; // YYYY-MM
  sourceTransactionId?: string;
  createdAt: string;
}

export interface Trip {
  id: string;
  name: string;
  destination?: string;
  budget: number;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  status: "active" | "completed";
  notes?: string;
  createdAt: string;
}

export const FIXED_EXPENSE_CATEGORIES = [
  "Home Loan",
  "Car Loan",
  "Personal Loan",
  "Chitti",
  "SIP / Investment",
  "Rent",
  "Insurance",
  "Subscription",
  "Other Fixed",
] as const;

export interface FixedExpense {
  id: string;
  title: string;
  category: string;
  amount: number;
  debitDay: number;
  accountId?: string;
  lastPaidMonth?: string; // YYYY-MM
  lastPaidDate?: string; // YYYY-MM-DD
  active: boolean;
  createdAt: string;
}

export interface Budget {
  id: string;
  category: string; // "Overall Monthly" or an ExpenseCategory
  monthlyLimit: number;
}

export interface CoinzData {
  version: number;
  currency: CurrencyCode;
  updatedAt: string;
  transactions: Transaction[];
  trips: Trip[];
  budgets: Budget[];
  accounts: BankAccount[];
  cards: CreditCard[];
  emis: EmiPlan[];
  fixedExpenses: FixedExpense[];
}
