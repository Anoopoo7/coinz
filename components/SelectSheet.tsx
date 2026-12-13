"use client";

import { useState } from "react";

export interface SelectOption {
  value: string;
  label: string;
  subLabel?: string;
  group?: string;
}

interface SelectSheetProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  title?: string;
  compact?: boolean;
  hasError?: boolean;
}

export function SelectSheet({
  value,
  onChange,
  options,
  placeholder = "Select...",
  title = "Select Option",
  compact = false,
  hasError = false,
}: SelectSheetProps) {
  const [open, setOpen] = useState(false);

  const selected = options.find((o) => o.value === value);

  // Preserve insertion order of groups
  const groups: Array<{ name: string | null; items: SelectOption[] }> = [];
  for (const opt of options) {
    const gName = opt.group ?? null;
    const existing = groups.find((g) => g.name === gName);
    if (existing) existing.items.push(opt);
    else groups.push({ name: gName, items: [opt] });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full rounded-xl border bg-white text-left flex items-center justify-between gap-2 transition-colors ${
          compact ? "px-3 py-2 text-xs" : "px-3 py-2.5 text-sm"
        } ${
          hasError
            ? "border-[#E11D48]"
            : "border-[#E5E5E0] focus:border-[#111214]"
        }`}
      >
        <span
          className={`truncate ${
            selected ? "text-[#111214] font-medium" : "text-[#9CA3AF]"
          }`}
        >
          {selected
            ? selected.subLabel
              ? `${selected.label} (${selected.subLabel})`
              : selected.label
            : placeholder}
        </span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#6B7280"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[430px] bg-white rounded-t-3xl p-5 pb-safe shadow-2xl max-h-[75dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-[#E5E5E0] rounded-full mx-auto mb-3 shrink-0" />
            <div className="flex items-center justify-between mb-3 shrink-0">
              <p className="text-sm font-semibold text-[#111214]">{title}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs font-medium text-[#6B7280] px-2.5 py-1 rounded-full bg-[#F6F6F3]"
              >
                Close
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 pr-0.5">
              {groups.map((grp) => (
                <div key={grp.name ?? "__default"} className="space-y-1">
                  {grp.name && (
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] px-2 pt-1">
                      {grp.name}
                    </p>
                  )}
                  <div className="space-y-1">
                    {grp.items.map((opt) => {
                      const active = opt.value === value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            onChange(opt.value);
                            setOpen(false);
                          }}
                          className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-left transition-colors ${
                            active
                              ? "bg-[#111214] text-white"
                              : "bg-[#F6F6F3]/70 text-[#111214] active:bg-[#EAEAE4]"
                          }`}
                        >
                          <span className="text-sm font-medium truncate">
                            {opt.label}
                          </span>
                          <span className="flex items-center gap-2 shrink-0 ml-2">
                            {opt.subLabel && (
                              <span
                                className={`text-xs tabular-nums ${
                                  active ? "text-[#D1D5DB]" : "text-[#6B7280]"
                                }`}
                              >
                                {opt.subLabel}
                              </span>
                            )}
                            {active && (
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M20 6 9 17l-5-5" />
                              </svg>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
