"use client";

import { Eye, Pencil, Trash2 } from "lucide-react";
import { formatDateId, formatRupiah } from "@/lib/format";
import type { CashOutDTO } from "@/models/types";

interface CashOutSectionProps {
  items: CashOutDTO[];
  totalAdminFee: number;
  totalCashOut: number;
  totalReceipts: number;
  onAdd: () => void;
  onView: (item: CashOutDTO) => void;
  onEdit: (item: CashOutDTO) => void;
  onDelete: (item: CashOutDTO) => void;
}

export function CashOutSection({
  items,
  totalAdminFee,
  totalCashOut,
  totalReceipts,
  onAdd,
  onView,
  onEdit,
  onDelete,
}: CashOutSectionProps) {
  const subtotalAmount = items.reduce((sum, item) => sum + item.amount, 0);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-100 text-xs font-bold text-indigo-800">
            2
          </span>
          2. Rincian Pengeluaran
        </h2>
        <button
          type="button"
          onClick={onAdd}
          className="text-xs font-semibold text-indigo-700 hover:text-indigo-800 hover:underline"
        >
          + Catat Pengeluaran
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="w-12 px-4 py-3 text-center">No</th>
              <th className="w-32 px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Keterangan & Kategori</th>
              <th className="w-32 px-4 py-3 text-right">Nominal</th>
              <th className="w-28 px-4 py-3 text-right">Admin</th>
              <th className="w-36 px-4 py-3 text-right">Total</th>
              <th className="w-32 px-4 py-3 text-center">Bukti</th>
              <th className="w-28 px-4 py-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm text-slate-400">
                  Belum ada data pengeluaran (Rp 0). Klik{" "}
                  <button
                    type="button"
                    onClick={onAdd}
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    + Catat Pengeluaran
                  </button>{" "}
                  untuk menambahkan transaksi dan bukti struk.
                </td>
              </tr>
            ) : (
              items.map((co, index) => (
                <tr
                  key={co.id}
                  onClick={() => onView(co)}
                  className="cursor-pointer transition-colors hover:bg-indigo-50/40"
                >
                  <td className="px-4 py-3 text-center text-xs font-medium text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                    {formatDateId(co.transactionDate, true)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{co.description}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {co.category}
                      </span>
                      {co.subWallet && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          Sub-Wallet: {co.subWallet.name}
                        </span>
                      )}
                      {co.receipt?.merchantName && (
                        <span className="text-[11px] text-slate-500">
                          • {co.receipt.merchantName}
                        </span>
                      )}
                    </div>
                    {co.notes && <div className="mt-0.5 text-xs text-slate-500">{co.notes}</div>}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-medium tabular-nums text-slate-700">
                    {formatRupiah(co.amount)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs tabular-nums text-slate-500">
                    {co.adminFee > 0 ? formatRupiah(co.adminFee) : "-"}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-rose-700">
                    {formatRupiah(co.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {co.receipt?.receiptNumber ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
                        Bukti {co.receipt.receiptNumber}/{totalReceipts}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        title="Lihat Detail Audit & Bukti"
                        onClick={() => onView(co)}
                        className="rounded-md p-1.5 text-indigo-500 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Edit"
                        onClick={() => onEdit(co)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Hapus"
                        onClick={() => onDelete(co)}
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
          <tfoot className="border-t-2 border-slate-200 bg-rose-50/50">
            <tr>
              <td
                colSpan={3}
                className="px-4 py-3 text-right text-xs font-extrabold uppercase tracking-wider text-slate-700"
              >
                Total Pengeluaran
              </td>
              <td className="px-4 py-3 text-right text-xs font-bold tabular-nums text-slate-700">
                {formatRupiah(subtotalAmount)}
              </td>
              <td className="px-4 py-3 text-right text-xs font-bold tabular-nums text-slate-600">
                {formatRupiah(totalAdminFee)}
              </td>
              <td className="px-4 py-3 text-right text-sm font-extrabold tabular-nums text-rose-800">
                {formatRupiah(totalCashOut)}
              </td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
