"use client";

import {
  CheckCircle2,
  Coins,
  Pencil,
  RotateCcw,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { SubWalletDTO } from "@/models/types";

export type SubWalletQuickMode = "allocate" | "use" | "refund";

interface SubWalletCardProps {
  item: SubWalletDTO;
  onEdit: (sw: SubWalletDTO) => void;
  onDelete: (sw: SubWalletDTO) => void;
  onQuickAction: (sw: SubWalletDTO, mode: SubWalletQuickMode) => void;
}

export function SubWalletCard({
  item: sw,
  onEdit,
  onDelete,
  onQuickAction,
}: SubWalletCardProps) {
  const totalConsumed = sw.usedAmount + sw.adminFeeAmount + sw.refundedAmount;
  const pct =
    sw.allocatedAmount > 0
      ? Math.min(100, Math.round((totalConsumed / sw.allocatedAmount) * 100))
      : 0;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-900">{sw.name}</h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  sw.status === "Selesai"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {sw.status === "Selesai" && <CheckCircle2 className="h-3 w-3" />}
                {sw.status}
              </span>
            </div>
            {sw._count && sw._count.cashOuts > 0 && (
              <div className="mt-0.5 text-[11px] text-slate-500">
                Tertaut ke {sw._count.cashOuts} transaksi pengeluaran
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(sw)}
              title="Edit manual"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(sw)}
              title="Hapus"
              className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Realisasi & Refund ({pct}%)</span>
            <span className="tabular-nums text-amber-800">
              Sisa: {formatRupiah(sw.remainingBalance)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                sw.remainingBalance === 0 ? "bg-emerald-500" : "bg-indigo-600"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-4">
          <div>
            <div className="text-[10px] font-semibold uppercase text-slate-500">Dialokasikan</div>
            <div className="mt-0.5 font-bold tabular-nums text-slate-900">
              {formatRupiah(sw.allocatedAmount)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase text-slate-500">Terpakai Riil</div>
            <div className="mt-0.5 font-bold tabular-nums text-indigo-700">
              {formatRupiah(sw.usedAmount)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase text-slate-500">Admin E-Wallet</div>
            <div className="mt-0.5 font-bold tabular-nums text-rose-700">
              {formatRupiah(sw.adminFeeAmount)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase text-slate-500">Refund</div>
            <div className="mt-0.5 font-bold tabular-nums text-emerald-700">
              {formatRupiah(sw.refundedAmount)}
            </div>
          </div>
        </div>

        {sw.notes && (
          <div className="mt-3 whitespace-pre-line rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
            {sw.notes}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
        <button
          type="button"
          onClick={() => onQuickAction(sw, "allocate")}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Coins className="h-3.5 w-3.5 text-indigo-600" />+ Top-up / Alokasi
        </button>
        <button
          type="button"
          onClick={() => onQuickAction(sw, "use")}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ShoppingBag className="h-3.5 w-3.5 text-amber-600" />+ Pemakaian Riil
        </button>
        <button
          type="button"
          onClick={() => onQuickAction(sw, "refund")}
          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />+ Refund ke Rekening
        </button>
      </div>
    </div>
  );
}
