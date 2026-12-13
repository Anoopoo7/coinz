import { promises as fs } from "fs";
import path from "path";
import type { CoinzData } from "./types";
import { createStarterData } from "./seed";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "coinz-data.json");

export function validateCoinzData(raw: unknown): raw is CoinzData {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.transactions)) return false;
  if (!Array.isArray(obj.trips)) return false;
  if (!Array.isArray(obj.budgets)) return false;
  if (typeof obj.currency !== "string") return false;
  return true;
}

export async function readCoinzData(): Promise<CoinzData> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const content = await fs.readFile(DATA_FILE, "utf8");
    const parsed: unknown = JSON.parse(content);
    if (validateCoinzData(parsed)) {
      return {
        ...parsed,
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
        cards: Array.isArray(parsed.cards) ? parsed.cards : [],
        emis: Array.isArray(parsed.emis) ? parsed.emis : [],
        fixedExpenses: Array.isArray(parsed.fixedExpenses)
          ? parsed.fixedExpenses
          : [],
      };
    }
  } catch {
    // File missing or unreadable: initialize with starter data
  }

  const starter = createStarterData();
  await writeCoinzData(starter);
  return starter;
}

export async function writeCoinzData(data: CoinzData): Promise<CoinzData> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const normalized: CoinzData = {
    version: data.version ?? 1,
    currency: data.currency ?? "INR",
    updatedAt: new Date().toISOString(),
    transactions: data.transactions ?? [],
    trips: data.trips ?? [],
    budgets: data.budgets ?? [],
    accounts: data.accounts ?? [],
    cards: data.cards ?? [],
    emis: data.emis ?? [],
    fixedExpenses: data.fixedExpenses ?? [],
  };

  const tmpFile = path.join(DATA_DIR, `coinz-data.${Date.now()}.tmp`);
  await fs.writeFile(tmpFile, JSON.stringify(normalized, null, 2), "utf8");
  await fs.rename(tmpFile, DATA_FILE);
  return normalized;
}
