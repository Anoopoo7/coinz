import { promises as fs } from "fs";
import path from "path";
import * as XLSX from "xlsx";
import { createStarterData } from "./seed";
import type {
  BankAccount,
  Budget,
  CoinzData,
  CreditCard,
  CurrencyCode,
  EmiPlan,
  FixedExpense,
  Transaction,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const EXCEL_FILE = path.join(DATA_DIR, "coinz-data.xlsx");
const LEGACY_JSON_FILE = path.join(DATA_DIR, "coinz-data.json");

export function validateCoinzData(raw: unknown): raw is CoinzData {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.transactions)) return false;
  if (!Array.isArray(obj.budgets)) return false;
  if (typeof obj.currency !== "string") return false;
  return true;
}

function sheetRows<T extends Record<string, unknown>>(
  wb: XLSX.WorkBook,
  name: string
): T[] {
  const sh = wb.Sheets[name];
  if (!sh) return [];
  return XLSX.utils.sheet_to_json<T>(sh, { defval: "" });
}

function strOrUndef(v: unknown): string | undefined {
  if (v === undefined || v === null) return undefined;
  const s = String(v).trim();
  return s ? s : undefined;
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function bool(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  const s = String(v).trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes";
}

export function workbookToCoinzData(wb: XLSX.WorkBook): CoinzData {
  const metaRows = sheetRows<{ key: string; value: string }>(wb, "Meta");
  const meta = new Map(metaRows.map((r) => [String(r.key), String(r.value)]));

  const transactions: Transaction[] = sheetRows<Record<string, unknown>>(
    wb,
    "Transactions"
  )
    .filter((r) => strOrUndef(r.title) || num(r.amount) > 0)
    .map((r, idx) => ({
      id: strOrUndef(r.id) ?? `tx-xls-${idx}-${Date.now()}`,
      date: strOrUndef(r.date) ?? new Date().toISOString().slice(0, 10),
      type: String(r.type).toLowerCase() === "income" ? "income" : "expense",
      title: strOrUndef(r.title) ?? "Entry",
      category: strOrUndef(r.category) ?? "Other",
      amount: num(r.amount),
      accountId: strOrUndef(r.accountId),
      cardId: strOrUndef(r.cardId),
      isCardPayment: bool(r.isCardPayment) || undefined,
      emiId: strOrUndef(r.emiId),
      isEmiInstallment: bool(r.isEmiInstallment) || undefined,
      note: strOrUndef(r.note),
      createdAt: strOrUndef(r.createdAt) ?? new Date().toISOString(),
    }));

  const accounts: BankAccount[] = sheetRows<Record<string, unknown>>(
    wb,
    "Accounts"
  )
    .filter((r) => strOrUndef(r.name))
    .map((r, idx) => ({
      id: strOrUndef(r.id) ?? `acc-xls-${idx}`,
      name: strOrUndef(r.name) ?? "Account",
      last4: strOrUndef(r.last4),
      openingBalance: num(r.openingBalance),
      createdAt: strOrUndef(r.createdAt) ?? new Date().toISOString(),
    }));

  const cards: CreditCard[] = sheetRows<Record<string, unknown>>(wb, "Cards")
    .filter((r) => strOrUndef(r.name))
    .map((r, idx) => {
      const billAmt = strOrUndef(r.billAmount);
      return {
        id: strOrUndef(r.id) ?? `card-xls-${idx}`,
        name: strOrUndef(r.name) ?? "Card",
        last4: strOrUndef(r.last4),
        creditLimit: num(r.creditLimit),
        sharedLimitGroup: strOrUndef(r.sharedLimitGroup),
        billingDay: num(r.billingDay, 15),
        dueDay: num(r.dueDay, 5),
        initialUsed: num(r.initialUsed),
        currentBill:
          billAmt !== undefined
            ? {
                amount: num(billAmt),
                paidAmount: num(r.billPaidAmount),
                generatedDate:
                  strOrUndef(r.billGeneratedDate) ??
                  new Date().toISOString().slice(0, 10),
                monthKey:
                  strOrUndef(r.billMonthKey) ??
                  new Date().toISOString().slice(0, 7),
              }
            : undefined,
        createdAt: strOrUndef(r.createdAt) ?? new Date().toISOString(),
      };
    });

  const emis: EmiPlan[] = sheetRows<Record<string, unknown>>(wb, "EMIs")
    .filter((r) => strOrUndef(r.title))
    .map((r, idx) => ({
      id: strOrUndef(r.id) ?? `emi-xls-${idx}`,
      title: strOrUndef(r.title) ?? "EMI",
      cardId: strOrUndef(r.cardId),
      totalAmount: num(r.totalAmount),
      monthlyAmount: num(r.monthlyAmount),
      totalMonths: num(r.totalMonths, 1),
      paidMonths: num(r.paidMonths, 0),
      startDate:
        strOrUndef(r.startDate) ?? new Date().toISOString().slice(0, 10),
      lastPaidDate: strOrUndef(r.lastPaidDate),
      lastPaidMonth: strOrUndef(r.lastPaidMonth),
      sourceTransactionId: strOrUndef(r.sourceTransactionId),
      createdAt: strOrUndef(r.createdAt) ?? new Date().toISOString(),
    }));

  const fixedExpenses: FixedExpense[] = sheetRows<Record<string, unknown>>(
    wb,
    "FixedExpenses"
  )
    .filter((r) => strOrUndef(r.title))
    .map((r, idx) => ({
      id: strOrUndef(r.id) ?? `fix-xls-${idx}`,
      title: strOrUndef(r.title) ?? "Fixed",
      category: strOrUndef(r.category) ?? "Other Fixed",
      amount: num(r.amount),
      debitDay: num(r.debitDay, 1),
      accountId: strOrUndef(r.accountId),
      lastPaidMonth: strOrUndef(r.lastPaidMonth),
      lastPaidDate: strOrUndef(r.lastPaidDate),
      active: r.active === "" ? true : bool(r.active),
      createdAt: strOrUndef(r.createdAt) ?? new Date().toISOString(),
    }));

  const budgets: Budget[] = sheetRows<Record<string, unknown>>(wb, "Budgets")
    .filter((r) => strOrUndef(r.category))
    .map((r, idx) => ({
      id: strOrUndef(r.id) ?? `b-xls-${idx}`,
      category: strOrUndef(r.category) ?? "Overall Monthly",
      monthlyLimit: num(r.monthlyLimit),
    }));

  return {
    version: num(meta.get("version"), 1),
    currency: (meta.get("currency") as CurrencyCode) || "INR",
    updatedAt: meta.get("updatedAt") || new Date().toISOString(),
    transactions,
    trips: [],
    budgets,
    accounts,
    cards,
    emis,
    fixedExpenses,
  };
}

function appendSheet(
  wb: XLSX.WorkBook,
  name: string,
  headers: string[],
  rows: Array<Record<string, unknown>>
) {
  const sh =
    rows.length > 0
      ? XLSX.utils.json_to_sheet(rows, { header: headers })
      : XLSX.utils.aoa_to_sheet([headers]);
  XLSX.utils.book_append_sheet(wb, sh, name);
}

export function coinzDataToWorkbookBuffer(data: CoinzData): Buffer {
  const wb = XLSX.utils.book_new();

  appendSheet(
    wb,
    "Transactions",
    [
      "id",
      "date",
      "type",
      "title",
      "category",
      "amount",
      "accountId",
      "cardId",
      "isCardPayment",
      "emiId",
      "isEmiInstallment",
      "note",
      "createdAt",
    ],
    (data.transactions ?? []).map((t) => ({
      id: t.id,
      date: t.date,
      type: t.type,
      title: t.title,
      category: t.category,
      amount: t.amount,
      accountId: t.accountId ?? "",
      cardId: t.cardId ?? "",
      isCardPayment: t.isCardPayment ? "true" : "",
      emiId: t.emiId ?? "",
      isEmiInstallment: t.isEmiInstallment ? "true" : "",
      note: t.note ?? "",
      createdAt: t.createdAt,
    }))
  );

  appendSheet(
    wb,
    "Accounts",
    ["id", "name", "last4", "openingBalance", "createdAt"],
    (data.accounts ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      last4: a.last4 ?? "",
      openingBalance: a.openingBalance,
      createdAt: a.createdAt,
    }))
  );

  appendSheet(
    wb,
    "Cards",
    [
      "id",
      "name",
      "last4",
      "creditLimit",
      "sharedLimitGroup",
      "billingDay",
      "dueDay",
      "initialUsed",
      "billAmount",
      "billPaidAmount",
      "billGeneratedDate",
      "billMonthKey",
      "createdAt",
    ],
    (data.cards ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      last4: c.last4 ?? "",
      creditLimit: c.creditLimit,
      sharedLimitGroup: c.sharedLimitGroup ?? "",
      billingDay: c.billingDay,
      dueDay: c.dueDay,
      initialUsed: c.initialUsed ?? 0,
      billAmount: c.currentBill ? c.currentBill.amount : "",
      billPaidAmount: c.currentBill ? c.currentBill.paidAmount : "",
      billGeneratedDate: c.currentBill ? c.currentBill.generatedDate : "",
      billMonthKey: c.currentBill ? c.currentBill.monthKey : "",
      createdAt: c.createdAt,
    }))
  );

  appendSheet(
    wb,
    "EMIs",
    [
      "id",
      "title",
      "cardId",
      "totalAmount",
      "monthlyAmount",
      "totalMonths",
      "paidMonths",
      "startDate",
      "lastPaidDate",
      "lastPaidMonth",
      "sourceTransactionId",
      "createdAt",
    ],
    (data.emis ?? []).map((e) => ({
      id: e.id,
      title: e.title,
      cardId: e.cardId ?? "",
      totalAmount: e.totalAmount,
      monthlyAmount: e.monthlyAmount,
      totalMonths: e.totalMonths,
      paidMonths: e.paidMonths,
      startDate: e.startDate,
      lastPaidDate: e.lastPaidDate ?? "",
      lastPaidMonth: e.lastPaidMonth ?? "",
      sourceTransactionId: e.sourceTransactionId ?? "",
      createdAt: e.createdAt,
    }))
  );

  appendSheet(
    wb,
    "FixedExpenses",
    [
      "id",
      "title",
      "category",
      "amount",
      "debitDay",
      "accountId",
      "lastPaidMonth",
      "lastPaidDate",
      "active",
      "createdAt",
    ],
    (data.fixedExpenses ?? []).map((f) => ({
      id: f.id,
      title: f.title,
      category: f.category,
      amount: f.amount,
      debitDay: f.debitDay,
      accountId: f.accountId ?? "",
      lastPaidMonth: f.lastPaidMonth ?? "",
      lastPaidDate: f.lastPaidDate ?? "",
      active: f.active ? "true" : "false",
      createdAt: f.createdAt,
    }))
  );

  appendSheet(
    wb,
    "Budgets",
    ["id", "category", "monthlyLimit"],
    (data.budgets ?? []).map((b) => ({
      id: b.id,
      category: b.category,
      monthlyLimit: b.monthlyLimit,
    }))
  );

  appendSheet(
    wb,
    "Meta",
    ["key", "value"],
    [
      { key: "version", value: String(data.version ?? 1) },
      { key: "currency", value: data.currency ?? "INR" },
      { key: "updatedAt", value: data.updatedAt ?? new Date().toISOString() },
    ]
  );

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export async function readCoinzData(): Promise<CoinzData> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const buf = await fs.readFile(EXCEL_FILE);
    const wb = XLSX.read(buf, { type: "buffer" });
    return workbookToCoinzData(wb);
  } catch {
    // If legacy JSON exists, migrate it once to Excel
    try {
      const legacy = await fs.readFile(LEGACY_JSON_FILE, "utf8");
      const parsed = JSON.parse(legacy) as unknown;
      if (validateCoinzData(parsed)) {
        const migrated = await writeCoinzData({
          ...parsed,
          accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
          cards: Array.isArray(parsed.cards) ? parsed.cards : [],
          emis: Array.isArray(parsed.emis) ? parsed.emis : [],
          fixedExpenses: Array.isArray(parsed.fixedExpenses)
            ? parsed.fixedExpenses
            : [],
        });
        return migrated;
      }
    } catch {
      // No legacy file
    }
  }

  const starter = createStarterData();
  return writeCoinzData(starter);
}

export async function writeCoinzData(data: CoinzData): Promise<CoinzData> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const normalized: CoinzData = {
    version: data.version ?? 1,
    currency: data.currency ?? "INR",
    updatedAt: new Date().toISOString(),
    transactions: data.transactions ?? [],
    trips: [],
    budgets: data.budgets ?? [],
    accounts: data.accounts ?? [],
    cards: data.cards ?? [],
    emis: data.emis ?? [],
    fixedExpenses: data.fixedExpenses ?? [],
  };

  const buf = coinzDataToWorkbookBuffer(normalized);
  const tmpFile = path.join(DATA_DIR, `coinz-data.${Date.now()}.tmp`);
  await fs.writeFile(tmpFile, buf);
  await fs.rename(tmpFile, EXCEL_FILE);
  return normalized;
}

export async function readExcelFileBuffer(): Promise<Buffer> {
  await readCoinzData();
  return fs.readFile(EXCEL_FILE);
}
