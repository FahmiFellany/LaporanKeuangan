import {
  formatDateId,
  formatRupiah,
  getDisplayFileUrl,
  isPdfUrl,
  parseReceiptItems,
} from "@/lib/format";
import type { CashOutDTO } from "@/models/types";

interface PrintReceiptPageProps {
  cashOut: CashOutDTO;
  totalReceipts: number;
  periodLabel: string;
}

export function PrintReceiptPage({
  cashOut: co,
  totalReceipts,
  periodLabel,
}: PrintReceiptPageProps) {
  const receipt = co.receipt;
  if (!receipt) return null;

  const items = parseReceiptItems(receipt.itemsJson);
  const fileSrc = getDisplayFileUrl(receipt.fileUrl);
  const pdf = isPdfUrl(receipt.fileUrl);

  return (
    <article className="print-page-break mt-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm print:mt-0 print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="mb-5 flex items-center justify-between border-b-2 border-slate-900 pb-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Lampiran Audit Bukti Transaksi • {periodLabel}
          </div>
          <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
            Bukti {receipt.receiptNumber} dari {totalReceipts}
          </h2>
        </div>
        <div className="text-right text-xs">
          <div className="font-bold text-slate-900">{receipt.transactionType}</div>
          <div className="text-slate-500">{formatDateId(co.transactionDate)}</div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 print:grid-cols-12">
        <div className="md:col-span-5 print:col-span-5">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Dokumentasi Struk / Nota
          </div>
          {fileSrc ? (
            pdf ? (
              <div className="rounded-xl border border-slate-300 bg-slate-50 p-4 text-xs text-slate-700">
                <div className="font-bold">Dokumen Lampiran PDF</div>
                <div className="mt-1 break-all font-mono text-[11px] text-slate-500">
                  {receipt.fileUrl}
                </div>
                <a
                  href={fileSrc}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block font-semibold text-indigo-600 underline print:hidden"
                >
                  Buka PDF di tab baru
                </a>
              </div>
            ) : (
              <div className="flex items-center justify-center rounded-xl border border-slate-300 bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fileSrc}
                  alt={`Bukti ${receipt.receiptNumber}`}
                  className="max-h-[165mm] w-full object-contain"
                />
              </div>
            )
          ) : (
            <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
              Tidak ada gambar struk terlampir
            </div>
          )}
        </div>

        <div className="space-y-4 md:col-span-7 print:col-span-7">
          <div>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Rincian Audit Bukti
            </div>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td className="w-40 border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                    Keterangan Laporan
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-bold text-slate-900">
                    {co.description}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                    Kategori
                  </td>
                  <td className="border border-slate-300 px-3 py-2">{co.category}</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                    Penerima / Merchant
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-semibold">
                    {receipt.merchantName}
                    {receipt.merchantLocation ? ` (${receipt.merchantLocation})` : ""}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                    Sumber Dana
                  </td>
                  <td className="border border-slate-300 px-3 py-2">{receipt.sourceAccount}</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                    No. Referensi / SN / RRN
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-mono text-[11px]">
                    {receipt.referenceNo || "-"}
                  </td>
                </tr>
                {receipt.qrisRefNo && (
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                      No. Ref QRIS
                    </td>
                    <td className="border border-slate-300 px-3 py-2 font-mono text-[11px]">
                      {receipt.qrisRefNo}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                    Nominal Utama
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-semibold tabular-nums">
                    {formatRupiah(co.amount)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                    Biaya Admin VA / Bank
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right tabular-nums">
                    {formatRupiah(co.adminFee)}
                  </td>
                </tr>
                <tr className="bg-slate-900 text-white">
                  <td className="border border-slate-900 px-3 py-2 font-bold uppercase">
                    Total Transaksi
                  </td>
                  <td className="border border-slate-900 px-3 py-2 text-right font-extrabold tabular-nums">
                    {formatRupiah(co.totalAmount)}
                  </td>
                </tr>
                {co.notes && (
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                      Catatan
                    </td>
                    <td className="border border-slate-300 px-3 py-2">{co.notes}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {items.length > 0 && (
            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Rincian Item Barang
              </div>
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100 text-left font-bold">
                    <th className="border border-slate-300 px-2.5 py-1.5">Nama Item</th>
                    <th className="w-14 border border-slate-300 px-2 py-1.5 text-center">Qty</th>
                    <th className="w-24 border border-slate-300 px-2 py-1.5 text-right">Harga</th>
                    <th className="w-28 border border-slate-300 px-2 py-1.5 text-right">
                      Subtotal
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, i) => (
                    <tr key={i}>
                      <td className="border border-slate-300 px-2.5 py-1.5">{it.name}</td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                        {it.qty}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right tabular-nums">
                        {formatRupiah(it.unitPrice)}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-semibold tabular-nums">
                        {formatRupiah(it.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
