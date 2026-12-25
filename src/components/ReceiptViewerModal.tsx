"use client";

import { ExternalLink, FileText, Pencil, Receipt as ReceiptIcon, X } from "lucide-react";
import {
  CashOutDTO,
  formatDateId,
  formatRupiah,
  getDisplayFileUrl,
  isPdfUrl,
  parseReceiptItems,
} from "@/lib/format";

interface ReceiptViewerModalProps {
  cashOut: CashOutDTO | null;
  totalReceipts: number;
  onClose: () => void;
  onEdit: (item: CashOutDTO) => void;
}

export function ReceiptViewerModal({
  cashOut,
  totalReceipts,
  onClose,
  onEdit,
}: ReceiptViewerModalProps) {
  if (!cashOut) return null;

  const receipt = cashOut.receipt;
  const items = parseReceiptItems(receipt?.itemsJson);
  const displayUrl = getDisplayFileUrl(receipt?.fileUrl);
  const isPdf = isPdfUrl(receipt?.fileUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <ReceiptIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Audit Bukti Transaksi
                </h2>
                {receipt?.receiptNumber ? (
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                    Bukti {receipt.receiptNumber} dari {totalReceipts}
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    Tanpa Lampiran Struk
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {cashOut.description} • {formatDateId(cashOut.transactionDate)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(cashOut);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body Side-by-Side */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Left: Receipt File Preview */}
          <div className="flex flex-col border-b border-slate-200 bg-slate-100/80 p-5 lg:col-span-5 lg:border-r lg:border-b-0">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Lampiran Foto / PDF Struk
              </span>
              {displayUrl && (
                <a
                  href={displayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Buka Asli <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {displayUrl ? (
              isPdf ? (
                <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xs">
                  <iframe
                    src={displayUrl}
                    title="Bukti PDF"
                    className="min-h-[420px] w-full flex-1"
                  />
                </div>
              ) : (
                <div className="flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={displayUrl}
                    alt={`Struk ${receipt?.merchantName || cashOut.description}`}
                    className="max-h-[480px] w-auto rounded-lg object-contain"
                  />
                </div>
              )
            ) : (
              <div className="flex min-h-[260px] flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white/70 p-6 text-center">
                <FileText className="mb-2 h-10 w-10 text-slate-300" />
                <div className="text-sm font-semibold text-slate-600">
                  Belum ada file struk diunggah
                </div>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Klik tombol &quot;Edit&quot; di kanan atas untuk mengunggah foto struk atau dokumen PDF bukti transaksi ini.
                </p>
              </div>
            )}
          </div>

          {/* Right: Structured Audit Table */}
          <div className="space-y-5 p-6 lg:col-span-7">
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                Detail Audit Transaksi
              </h3>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-slate-50/70">
                      <td className="w-44 px-4 py-2.5 text-xs font-semibold text-slate-500">
                        Tanggal Transaksi
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {formatDateId(cashOut.transactionDate)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                        Keterangan
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {cashOut.description}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/70">
                      <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                        Kategori
                      </td>
                      <td className="px-4 py-2.5 text-slate-800">{cashOut.category}</td>
                    </tr>
                    {receipt && (
                      <>
                        <tr>
                          <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                            Jenis Transaksi
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="inline-flex rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                              {receipt.transactionType}
                            </span>
                          </td>
                        </tr>
                        <tr className="bg-slate-50/70">
                          <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                            Penerima / Merchant
                          </td>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {receipt.merchantName}
                            {receipt.merchantLocation ? ` — ${receipt.merchantLocation}` : ""}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                            Sumber Dana
                          </td>
                          <td className="px-4 py-2.5 text-slate-800">{receipt.sourceAccount}</td>
                        </tr>
                        <tr className="bg-slate-50/70">
                          <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                            No. Referensi / SN / RRN
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-900">
                            {receipt.referenceNo || "-"}
                          </td>
                        </tr>
                        {receipt.qrisRefNo && (
                          <tr>
                            <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                              No. Ref QRIS
                            </td>
                            <td className="px-4 py-2.5 font-mono text-xs text-slate-800">
                              {receipt.qrisRefNo}
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                    {cashOut.subWallet && (
                      <tr className="bg-slate-50/70">
                        <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                          Tautan Sub-Wallet
                        </td>
                        <td className="px-4 py-2.5 font-medium text-amber-800">
                          {cashOut.subWallet.name}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                        Nominal Utama
                      </td>
                      <td className="px-4 py-2.5 font-semibold tabular-nums text-slate-900">
                        {formatRupiah(cashOut.amount)}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/70">
                      <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                        Biaya Admin VA/Bank
                      </td>
                      <td className="px-4 py-2.5 tabular-nums text-slate-800">
                        {formatRupiah(cashOut.adminFee)}
                        {!cashOut.includeAdminInTotal && cashOut.adminFee > 0 && (
                          <span className="ml-2 text-xs text-slate-500">
                            (tidak digabung ke total)
                          </span>
                        )}
                      </td>
                    </tr>
                    <tr className="bg-indigo-50/70">
                      <td className="px-4 py-3 text-xs font-bold uppercase text-indigo-900">
                        Total Dihitung ke Laporan
                      </td>
                      <td className="px-4 py-3 text-base font-bold tabular-nums text-indigo-900">
                        {formatRupiah(cashOut.totalAmount)}
                      </td>
                    </tr>
                    {cashOut.notes && (
                      <tr>
                        <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                          Catatan
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{cashOut.notes}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Rincian Item Barang */}
            {items.length > 0 && (
              <div>
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Rincian Item Barang / Belanja
                </h3>
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-3.5 py-2">Nama Item</th>
                        <th className="px-3 py-2 text-center">Qty</th>
                        <th className="px-3 py-2 text-right">Harga Satuan</th>
                        <th className="px-3.5 py-2 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="px-3.5 py-2 font-medium text-slate-900">
                            {it.name}
                          </td>
                          <td className="px-3 py-2 text-center tabular-nums text-slate-600">
                            {it.qty}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                            {formatRupiah(it.unitPrice)}
                          </td>
                          <td className="px-3.5 py-2 text-right font-semibold tabular-nums text-slate-900">
                            {formatRupiah(it.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 font-semibold">
                      <tr>
                        <td colSpan={3} className="px-3.5 py-2 text-right text-xs text-slate-600">
                          Total Rincian Item
                        </td>
                        <td className="px-3.5 py-2 text-right tabular-nums text-slate-900">
                          {formatRupiah(items.reduce((s, x) => s + x.subtotal, 0))}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
