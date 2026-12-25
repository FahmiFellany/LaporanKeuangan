"use client";

import { useMemo } from "react";
import { BarChart3 } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { CashOutDTO } from "@/models/types";

interface CategoryBreakdownCardProps {
  items: CashOutDTO[];
  activeCategory: string;
  onSelectCategory: (category: string) => void;
}

const BAR_COLORS = [
  "bg-indigo-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-teal-500",
  "bg-slate-500",
];

export function CategoryBreakdownCard({
  items,
  activeCategory,
  onSelectCategory,
}: CategoryBreakdownCardProps) {
  const { rows, grandTotal } = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    let sum = 0;

    for (const item of items) {
      const cat = item.category || "Lain-lain";
      const current = map.get(cat) ?? { total: 0, count: 0 };
      current.total += item.totalAmount;
      current.count += 1;
      map.set(cat, current);
      sum += item.totalAmount;
    }

    const sorted = Array.from(map.entries())
      .map(([category, info]) => ({
        category,
        total: info.total,
        count: info.count,
        percent: sum > 0 ? (info.total / sum) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return { rows: sorted, grandTotal: sum };
  }, [items]);

  if (rows.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold tracking-tight text-slate-900">
              Distribusi Pengeluaran per Kategori
            </h2>
            <p className="text-[11px] text-slate-500">
              Klik kategori untuk memfilter rincian pengeluaran di bawah
            </p>
          </div>
        </div>
        <div className="text-xs font-semibold tabular-nums text-slate-600">
          Total: <span className="font-extrabold text-slate-900">{formatRupiah(grandTotal)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {rows.map((row, idx) => {
          const isSelected = activeCategory === row.category;
          const barColor = BAR_COLORS[idx % BAR_COLORS.length];

          return (
            <button
              key={row.category}
              type="button"
              onClick={() => onSelectCategory(isSelected ? "" : row.category)}
              className={`rounded-xl border p-3 text-left transition-all ${
                isSelected
                  ? "border-indigo-400 bg-indigo-50/70 ring-1 ring-indigo-300"
                  : "border-slate-100 bg-slate-50/60 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${barColor}`} />
                  <span className="truncate font-bold text-slate-800">{row.category}</span>
                  <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/70">
                    {row.count}x
                  </span>
                </div>
                <div className="shrink-0 font-bold tabular-nums text-slate-900">
                  {formatRupiah(row.total)}{" "}
                  <span className="text-[11px] font-medium text-slate-500">
                    ({row.percent.toFixed(1)}%)
                  </span>
                </div>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className={`h-full rounded-full transition-all ${barColor}`}
                  style={{ width: `${Math.max(2, Math.min(100, row.percent))}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
