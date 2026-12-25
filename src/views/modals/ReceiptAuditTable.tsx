"use client";

import { formatDateId, formatRupiah, parseReceiptItems } from "@/lib/format";
import type { CashOutDTO } from "@/models/types";

interface ReceiptAuditTableProps {
  cashOut: CashOutDTO;
}

export function ReceiptAuditTable({ cashOut }: ReceiptAuditTableProps) {
  const receipt = cashOut.receipt;
  const items = parseReceiptItems(receipt?.itemsJson);

  return (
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
                <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">Keterangan</td>
                <td className="px-4 py-2.5 font-semibold text-slate-900">{cashOut.description}</td>
              </tr>
              <tr className="bg-slate-50/70">
                <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">Kategori</td>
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
                <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">Nominal Utama</td>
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
                    <span className="ml-2 text-xs text-slate-500">(tidak digabung ke total)</span>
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
                  <td className="px-4 py-2.5 text-xs font-semibold text-slate-500">Catatan</td>
                  <td className="px-4 py-2.5 text-slate-700">{cashOut.notes}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
                    <td className="px-3.5 py-2 font-medium text-slate-900">{it.name}</td>
                    <td className="px-3 py-2 text-center tabular-nums text-slate-600">{it.qty}</td>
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
  );
}
