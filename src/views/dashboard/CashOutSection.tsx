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
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-100 text-xs font-bold text-indigo-800">
            2
          </span>
          <span>Rincian Pengeluaran</span>
        </h2>
        <button
          type="button"
          onClick={onAdd}
          className="shrink-0 text-xs font-semibold text-indigo-700 hover:text-indigo-800 hover:underline"
        >
          + Pengeluaran
        </button>
      </div>

      {/* Tampilan Card Khusus HP */}
      <div className="space-y-2.5 md:hidden">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-7 text-center text-xs text-slate-400">
            Belum ada data pengeluaran (Rp 0). Klik{" "}
            <button
              type="button"
              onClick={onAdd}
              className="font-semibold text-indigo-600 hover:underline"
            >
              + Pengeluaran
            </button>{" "}
            untuk menambahkan transaksi dan bukti struk.
          </div>
        ) : (
          items.map((co, index) => (
            <div
              key={co.id}
              onClick={() => onView(co)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs active:bg-indigo-50/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <span className="text-slate-400">#{index + 1}</span>
                    <span>{formatDateId(co.transactionDate, true)}</span>
                    {co.receipt?.receiptNumber && (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                        Bukti {co.receipt.receiptNumber}/{totalReceipts}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">{co.description}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {co.category}
                    </span>
                    {co.subWallet && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        {co.subWallet.name}
                      </span>
                    )}
                    {co.receipt?.merchantName && (
                      <span className="truncate text-[11px] text-slate-500">
                        • {co.receipt.merchantName}
                      </span>
                    )}
                  </div>
                  {co.notes && <div className="mt-1 text-xs text-slate-500">{co.notes}</div>}
                </div>

                <div className="shrink-0 text-right">
                  <div className="text-sm font-extrabold tabular-nums text-rose-700">
                    {formatRupiah(co.totalAmount)}
                  </div>
                  {co.adminFee > 0 && (
                    <div className="mt-0.5 text-[10px] tabular-nums text-slate-500">
                      Admin {formatRupiah(co.adminFee)}
                    </div>
                  )}
                </div>
              </div>

              <div
                className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onView(co)}
                  className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Eye className="h-3 w-3" /> Bukti
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(co)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(co)}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3 w-3" /> Hapus
                </button>
              </div>
            </div>
          ))
        )}

        <div className="rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Total Pengeluaran
            </span>
            <span className="text-sm font-extrabold tabular-nums text-rose-800">
              {formatRupiah(totalCashOut)}
            </span>
          </div>
          {totalAdminFee > 0 && (
            <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
              <span>Pokok: {formatRupiah(subtotalAmount)}</span>
              <span>Admin: {formatRupiah(totalAdminFee)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Tampilan Tabel Tablet & Desktop */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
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
