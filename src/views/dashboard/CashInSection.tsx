"use client";

import { Pencil, Trash2 } from "lucide-react";
import { formatDateId, formatRupiah } from "@/lib/format";
import type { CashInDTO } from "@/models/types";

interface CashInSectionProps {
  items: CashInDTO[];
  totalCashIn: number;
  onAdd: () => void;
  onEdit: (item: CashInDTO) => void;
  onDelete: (item: CashInDTO) => void;
}

export function CashInSection({
  items,
  totalCashIn,
  onAdd,
  onEdit,
  onDelete,
}: CashInSectionProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 text-xs font-bold text-emerald-800">
            1
          </span>
          1. Ringkasan Dana Masuk
        </h2>
        <button
          type="button"
          onClick={onAdd}
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
        >
          + Tambah Dana Masuk
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="w-12 px-4 py-3 text-center">No</th>
              <th className="w-36 px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Keterangan Pemasukan</th>
              <th className="w-40 px-4 py-3">Sumber Dana</th>
              <th className="w-40 px-4 py-3 text-right">Nominal</th>
              <th className="w-24 px-4 py-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
                  Belum ada data dana masuk (Rp 0). Klik{" "}
                  <button
                    type="button"
                    onClick={onAdd}
                    className="font-semibold text-emerald-600 hover:underline"
                  >
                    + Tambah Dana Masuk
                  </button>{" "}
                  untuk mencatat Saldo Awal atau pemasukan.
                </td>
              </tr>
            ) : (
              items.map((ci, index) => (
                <tr key={ci.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 text-center text-xs font-medium text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                    {ci.isInitialBalance || !ci.date ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span>-</span>
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                          Saldo Awal
                        </span>
                      </span>
                    ) : (
                      formatDateId(ci.date, true)
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{ci.description}</div>
                    {ci.notes && <div className="mt-0.5 text-xs text-slate-500">{ci.notes}</div>}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-700">
                    <span className="rounded-md bg-slate-100 px-2 py-1">{ci.sourceAccount}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-emerald-700">
                    {formatRupiah(ci.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        title="Edit"
                        onClick={() => onEdit(ci)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Hapus"
                        onClick={() => onDelete(ci)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="border-t-2 border-slate-200 bg-emerald-50/50">
            <tr>
              <td
                colSpan={4}
                className="px-4 py-3 text-right text-xs font-extrabold uppercase tracking-wider text-slate-700"
              >
                Total Dana Tersedia
              </td>
              <td className="px-4 py-3 text-right text-sm font-extrabold tabular-nums text-emerald-800">
                {formatRupiah(totalCashIn)}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
