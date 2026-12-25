import { getReportData } from "@/lib/report";
import {
  formatDateId,
  formatRupiah,
  getDisplayFileUrl,
  isPdfUrl,
  parseReceiptItems,
} from "@/lib/format";
import { PrintToolbar } from "@/components/PrintToolbar";

export const dynamic = "force-dynamic";

interface PrintPageProps {
  searchParams: Promise<{ startDate?: string; endDate?: string }>;
}

export default async function PrintPage({ searchParams }: PrintPageProps) {
  const params = await searchParams;
  const startDate = params.startDate || "";
  const endDate = params.endDate || "";
  const report = await getReportData(startDate || null, endDate || null);

  const expensesWithReceipts = report.cashOuts.filter((co) => Boolean(co.receipt));
  const totalReceipts = expensesWithReceipts.length;
  const printedAt = formatDateId(new Date());

  return (
    <div className="mx-auto max-w-[220mm] px-4 py-6 print:max-w-none print:p-0">
      <PrintToolbar
        initialStartDate={startDate}
        initialEndDate={endDate}
        receiptCount={totalReceipts}
      />

      {/* PAGE 1: REKAPITULASI LAPORAN */}
      <article className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
        {/* Document Header */}
        <header className="mb-6 border-b-2 border-slate-900 pb-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                Laporan Keuangan & Rekapitulasi Saldo
              </h1>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Periode Laporan:{" "}
                <span className="font-bold text-slate-900">{report.periodLabel}</span>
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <div>Tanggal Cetak: {printedAt}</div>
              <div>Total Lampiran: {totalReceipts} Bukti</div>
            </div>
          </div>
        </header>

        {/* 1. Ringkasan Dana Masuk */}
        <section className="mb-6">
          <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-900">
            1. Ringkasan Dana Masuk
          </h2>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-slate-100 text-left font-bold text-slate-800">
                <th className="w-10 border border-slate-300 px-2.5 py-2 text-center">No</th>
                <th className="w-28 border border-slate-300 px-2.5 py-2">Tanggal</th>
                <th className="border border-slate-300 px-2.5 py-2">Keterangan Pemasukan</th>
                <th className="w-32 border border-slate-300 px-2.5 py-2">Sumber Dana</th>
                <th className="w-32 border border-slate-300 px-2.5 py-2 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody>
              {report.cashIns.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="border border-slate-300 px-3 py-4 text-center text-slate-500"
                  >
                    Belum ada data dana masuk (Rp 0)
                  </td>
                </tr>
              ) : (
                report.cashIns.map((ci, idx) => (
                  <tr key={ci.id}>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">
                      {ci.isInitialBalance || !ci.date ? "-" : formatDateId(ci.date, true)}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-medium">
                      {ci.description}
                      {ci.notes && (
                        <div className="text-[10px] font-normal text-slate-500">
                          {ci.notes}
                        </div>
                      )}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">
                      {ci.sourceAccount}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold tabular-nums">
                      {formatRupiah(ci.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-extrabold">
                <td
                  colSpan={4}
                  className="border border-slate-300 px-2.5 py-2 text-right uppercase"
                >
                  Total Dana Tersedia
                </td>
                <td className="border border-slate-300 px-2.5 py-2 text-right tabular-nums">
                  {formatRupiah(report.summary.totalCashIn)}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>

        {/* 2. Rincian Pengeluaran */}
        <section className="mb-6">
          <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-900">
            2. Rincian Pengeluaran
          </h2>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-slate-100 text-left font-bold text-slate-800">
                <th className="w-10 border border-slate-300 px-2 py-2 text-center">No</th>
                <th className="w-24 border border-slate-300 px-2 py-2">Tanggal</th>
                <th className="border border-slate-300 px-2 py-2">Keterangan & Kategori</th>
                <th className="w-24 border border-slate-300 px-2 py-2 text-right">Nominal</th>
                <th className="w-20 border border-slate-300 px-2 py-2 text-right">Admin</th>
                <th className="w-28 border border-slate-300 px-2 py-2 text-right">Total</th>
                <th className="w-24 border border-slate-300 px-2 py-2 text-center">Bukti</th>
              </tr>
            </thead>
            <tbody>
              {report.cashOuts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="border border-slate-300 px-3 py-4 text-center text-slate-500"
                  >
                    Belum ada data pengeluaran (Rp 0)
                  </td>
                </tr>
              ) : (
                report.cashOuts.map((co, idx) => (
                  <tr key={co.id}>
                    <td className="border border-slate-300 px-2 py-1.5 text-center">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5">
                      {formatDateId(co.transactionDate, true)}
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5">
                      <div className="font-medium">{co.description}</div>
                      <div className="text-[10px] text-slate-500">
                        {co.category}
                        {co.notes ? ` • ${co.notes}` : ""}
                      </div>
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5 text-right tabular-nums">
                      {formatRupiah(co.amount)}
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5 text-right tabular-nums">
                      {co.adminFee > 0 ? formatRupiah(co.adminFee) : "-"}
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5 text-right font-semibold tabular-nums">
                      {formatRupiah(co.totalAmount)}
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold">
                      {co.receipt?.receiptNumber
                        ? `Bukti ${co.receipt.receiptNumber}/${totalReceipts}`
                        : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-extrabold">
                <td
                  colSpan={3}
                  className="border border-slate-300 px-2 py-2 text-right uppercase"
                >
                  Total Pengeluaran
                </td>
                <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                  {formatRupiah(report.cashOuts.reduce((s, x) => s + x.amount, 0))}
                </td>
                <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                  {formatRupiah(report.summary.totalAdminFee)}
                </td>
                <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                  {formatRupiah(report.summary.totalCashOut)}
                </td>
                <td className="border border-slate-300" />
              </tr>
            </tfoot>
          </table>
        </section>

        {/* 3. Rekapitulasi Saldo Akhir */}
        <section className="print-avoid-break">
          <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-900">
            3. Rekapitulasi Saldo Akhir
          </h2>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <tbody>
              <tr>
                <td className="border border-slate-300 px-3 py-2 font-semibold">
                  Total Dana Tersedia
                </td>
                <td className="w-40 border border-slate-300 px-3 py-2 text-right font-bold tabular-nums">
                  {formatRupiah(report.summary.totalCashIn)}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-2 font-semibold">
                  Total Pengeluaran
                </td>
                <td className="border border-slate-300 px-3 py-2 text-right font-bold tabular-nums">
                  - {formatRupiah(report.summary.totalCashOut)}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-2 font-semibold">
                  Saldo Sisa dari Belanja (Sub-Wallet / E-Wallet)
                  {report.subWallets.length > 0 && (
                    <div className="mt-1 text-[10px] font-normal text-slate-600">
                      {report.subWallets
                        .map((sw) => `${sw.name}: ${formatRupiah(sw.remainingBalance)}`)
                        .join(" | ")}
                    </div>
                  )}
                </td>
                <td className="border border-slate-300 px-3 py-2 text-right font-bold tabular-nums">
                  + {formatRupiah(report.summary.totalSubWalletRemaining)}
                </td>
              </tr>
              <tr className="bg-slate-900 text-white">
                <td className="border border-slate-900 px-3 py-2.5 font-extrabold uppercase">
                  Sisa Saldo Akhir (Tunai / Rekening)
                </td>
                <td className="border border-slate-900 px-3 py-2.5 text-right text-sm font-extrabold tabular-nums">
                  {formatRupiah(report.summary.finalBalance)}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </article>

      {/* ATTACHMENT PAGES: BUKTI 1 DARI N ... BUKTI N DARI N */}
      {expensesWithReceipts.map((co) => {
        const receipt = co.receipt!;
        const items = parseReceiptItems(receipt.itemsJson);
        const fileSrc = getDisplayFileUrl(receipt.fileUrl);
        const pdf = isPdfUrl(receipt.fileUrl);

        return (
          <article
            key={co.id}
            className="print-page-break mt-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm print:mt-0 print:rounded-none print:border-0 print:p-0 print:shadow-none"
          >
            {/* Header Bukti X dari N */}
            <header className="mb-5 flex items-center justify-between border-b-2 border-slate-900 pb-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Lampiran Audit Bukti Transaksi • {report.periodLabel}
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
              {/* Foto Struk */}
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

              {/* Detail Audit Transaksi */}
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
                        <td className="border border-slate-300 px-3 py-2">
                          {receipt.sourceAccount}
                        </td>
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

                {/* Rincian Item Barang */}
                {items.length > 0 && (
                  <div>
                    <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Rincian Item Barang
                    </div>
                    <table className="w-full border-collapse border border-slate-300 text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-left font-bold">
                          <th className="border border-slate-300 px-2.5 py-1.5">Nama Item</th>
                          <th className="w-14 border border-slate-300 px-2 py-1.5 text-center">
                            Qty
                          </th>
                          <th className="w-24 border border-slate-300 px-2 py-1.5 text-right">
                            Harga
                          </th>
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
      })}
    </div>
  );
}
