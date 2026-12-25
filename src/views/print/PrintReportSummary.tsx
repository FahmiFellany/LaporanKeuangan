import { formatDateId, formatRupiah } from "@/lib/format";
import type { ReportResponseDTO } from "@/models/types";

interface PrintReportSummaryProps {
  report: ReportResponseDTO;
  totalReceipts: number;
  printedAt: string;
}

export function PrintReportSummary({
  report,
  totalReceipts,
  printedAt,
}: PrintReportSummaryProps) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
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
                <td colSpan={5} className="border border-slate-300 px-3 py-4 text-center text-slate-500">
                  Belum ada data dana masuk (Rp 0)
                </td>
              </tr>
            ) : (
              report.cashIns.map((ci, idx) => (
                <tr key={ci.id}>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-center">{idx + 1}</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    {ci.isInitialBalance || !ci.date ? "-" : formatDateId(ci.date, true)}
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5 font-medium">
                    {ci.description}
                    {ci.notes && (
                      <div className="text-[10px] font-normal text-slate-500">{ci.notes}</div>
                    )}
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5">{ci.sourceAccount}</td>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold tabular-nums">
                    {formatRupiah(ci.amount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-extrabold">
              <td colSpan={4} className="border border-slate-300 px-2.5 py-2 text-right uppercase">
                Total Dana Tersedia
              </td>
              <td className="border border-slate-300 px-2.5 py-2 text-right tabular-nums">
                {formatRupiah(report.summary.totalCashIn)}
              </td>
            </tr>
          </tfoot>
        </table>
      </section>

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
                <td colSpan={7} className="border border-slate-300 px-3 py-4 text-center text-slate-500">
                  Belum ada data pengeluaran (Rp 0)
                </td>
              </tr>
            ) : (
              report.cashOuts.map((co, idx) => (
                <tr key={co.id}>
                  <td className="border border-slate-300 px-2 py-1.5 text-center">{idx + 1}</td>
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
              <td colSpan={3} className="border border-slate-300 px-2 py-2 text-right uppercase">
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
              <td className="border border-slate-300 px-3 py-2 font-semibold">Total Pengeluaran</td>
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
  );
}
