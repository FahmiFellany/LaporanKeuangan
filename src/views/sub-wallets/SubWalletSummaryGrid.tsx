"use client";

import { formatRupiah } from "@/lib/format";
import type { SubWalletDTO } from "@/models/types";

interface SubWalletSummaryGridProps {
  items: SubWalletDTO[];
}

export function SubWalletSummaryGrid({ items }: SubWalletSummaryGridProps) {
  const totals = items.reduce(
    (acc, sw) => ({
      allocated: acc.allocated + sw.allocatedAmount,
      used: acc.used + sw.usedAmount,
      admin: acc.admin + sw.adminFeeAmount,
      refunded: acc.refunded + sw.refundedAmount,
      remaining: acc.remaining + sw.remainingBalance,
    }),
    { allocated: 0, used: 0, admin: 0, refunded: 0, remaining: 0 }
  );

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Total Dialokasikan
        </div>
        <div className="mt-2 text-lg font-extrabold tabular-nums text-slate-900">
          {formatRupiah(totals.allocated)}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Terpakai Riil
        </div>
        <div className="mt-2 text-lg font-extrabold tabular-nums text-indigo-700">
          {formatRupiah(totals.used)}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Admin E-Wallet
        </div>
        <div className="mt-2 text-lg font-extrabold tabular-nums text-rose-700">
          {formatRupiah(totals.admin)}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Refund ke Rekening
        </div>
        <div className="mt-2 text-lg font-extrabold tabular-nums text-emerald-700">
          {formatRupiah(totals.refunded)}
        </div>
      </div>
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
          Saldo Sisa dari Belanja
        </div>
        <div className="mt-2 text-lg font-extrabold tabular-nums text-amber-900">
          {formatRupiah(totals.remaining)}
        </div>
      </div>
    </div>
  );
}
