"use client";

import { useRef, useState } from "react";
import { getTodayKey } from "@/lib/calculations";
import { CURRENCY_CONFIG, type CoinzData, type CurrencyCode } from "@/lib/types";
import type { SyncState } from "@/lib/useCoinzStore";

interface DataViewProps {
  data: CoinzData;
  syncState: SyncState;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onCurrencyChange: (c: CurrencyCode) => void;
  onImportJson: (raw: string) => Promise<{ ok: boolean; error?: string }>;
  onClearAll: () => void;
  onLoadSample: () => void;
}

export function DataView({
  data,
  syncState,
  canInstallPwa,
  onInstallPwa,
  onCurrencyChange,
  onImportJson,
  onClearAll,
  onLoadSample,
}: DataViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);

  const jsonString = JSON.stringify(data, null, 2);
  const fileName = `coinz-data-${getTodayKey()}.json`;

  function handleDownload() {
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Downloaded ${fileName}`);
  }

  async function handleShare() {
    const file = new File([jsonString], fileName, { type: "application/json" });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: "Coinz Money Flow JSON",
          text: "My Coinz money flow backup JSON",
          files: [file],
        });
        setStatusMsg("Shared JSON file");
        return;
      } catch {
        // Fallback to download if user cancels or share fails
      }
    }
    handleDownload();
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await onImportJson(text);
    setStatusMsg(res.ok ? "Imported JSON & synced to disk" : res.error ?? "Import failed");
    e.target.value = "";
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-[#111214]">
          Portable JSON &amp; Settings
        </h2>
        <p className="text-xs text-[#6B7280]">
          No database — stored in <code className="font-mono text-[#111214]">data/coinz-data.json</code>
        </p>
      </div>

      {/* Sync Status Card */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">File Sync Status</p>
          <p className="text-sm font-semibold text-[#111214] mt-0.5">
            {syncState === "synced"
              ? "Saved to coinz-data.json"
              : syncState === "saving"
              ? "Writing JSON..."
              : syncState === "offline"
              ? "Offline (cached locally)"
              : "Loading..."}
          </p>
        </div>
        <span
          className={`w-2.5 h-2.5 rounded-full ${
            syncState === "synced"
              ? "bg-[#0D9488]"
              : syncState === "offline"
              ? "bg-[#D97706]"
              : "bg-[#9CA3AF]"
          }`}
        />
      </div>

      {/* Send / Export / Import JSON */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3">
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
          Send &amp; Track JSON
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleShare}
            className="py-2.5 px-3 rounded-xl bg-[#111214] text-white text-xs font-semibold"
          >
            Send / Share JSON
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="py-2.5 px-3 rounded-xl bg-[#F6F6F3] text-[#111214] text-xs font-semibold"
          >
            Download .json
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#D1D5DB] text-xs font-semibold text-[#4B5563]"
        >
          Import / Restore from .json file
        </button>

        {statusMsg && (
          <p className="text-xs text-[#0D9488] font-medium text-center">
            {statusMsg}
          </p>
        )}
      </div>

      {/* Currency */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-2">
        <label className="block text-xs font-medium text-[#6B7280] uppercase tracking-wider">
          Currency
        </label>
        <select
          value={data.currency}
          onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
          className="w-full rounded-xl border border-[#E5E5E0] bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-[#111214]"
        >
          {(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map((code) => (
            <option key={code} value={code}>
              {CURRENCY_CONFIG[code].label}
            </option>
          ))}
        </select>
      </div>

      {/* PWA Install */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-2">
        <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
          Mobile App (PWA)
        </p>
        {canInstallPwa ? (
          <button
            type="button"
            onClick={onInstallPwa}
            className="w-full py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold"
          >
            Install Coinz on Home Screen
          </button>
        ) : (
          <p className="text-xs text-[#6B7280] leading-relaxed">
            On iPhone: tap <strong className="text-[#111214]">Share</strong> →{" "}
            <strong className="text-[#111214]">Add to Home Screen</strong>. On Android
            Chrome: tap <strong className="text-[#111214]">Menu</strong> →{" "}
            <strong className="text-[#111214]">Install App</strong>.
          </p>
        )}
      </div>

      {/* Raw JSON & Reset */}
      <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => setShowRaw(!showRaw)}
            className="font-semibold text-[#111214]"
          >
            {showRaw ? "Hide" : "Inspect"} Raw JSON ({data.transactions.length} entries)
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLoadSample}
              className="text-[#6B7280]"
            >
              Load Sample
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="text-[#E11D48] font-medium"
            >
              Clear All
            </button>
          </div>
        </div>

        {showRaw && (
          <pre className="max-h-56 overflow-auto rounded-xl bg-[#111214] text-[#E5E7EB] p-3 text-[11px] font-mono leading-relaxed">
            {jsonString}
          </pre>
        )}
      </div>
    </div>
  );
}
