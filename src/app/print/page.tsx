import Link from "next/link";
import { FileImage } from "lucide-react";
import { reportModel } from "@/models/ReportModel";
import { PrintToolbar } from "@/views/print/PrintToolbar";
import { PrintReceiptPage } from "@/views/print/PrintReceiptPage";

export const dynamic = "force-dynamic";

interface PrintPageProps {
  searchParams: Promise<{ startDate?: string; endDate?: string }>;
}

export default async function PrintPage({ searchParams }: PrintPageProps) {
  const params = await searchParams;
  const startDate = params.startDate || "";
  const endDate = params.endDate || "";
  const report = await reportModel.generate(startDate || null, endDate || null);

  const expensesWithReceipts = report.cashOuts.filter((co) => Boolean(co.receipt));
  const totalReceipts = expensesWithReceipts.length;

  return (
    <div className="mx-auto max-w-[210mm] px-4 py-6">
      <PrintToolbar
        initialStartDate={startDate}
        initialEndDate={endDate}
        periodLabel={report.periodLabel}
        cashOuts={report.cashOuts}
      />

      {totalReceipts === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <FileImage className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800">
            Belum Ada Bukti Struk pada Periode Ini
          </h2>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Tambahkan transaksi pengeluaran beserta bukti struk di Dashboard terlebih dahulu, atau
            ubah filter tanggal periode di atas untuk mengunduh PDF Lampiran Bukti Struk.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      ) : (
        expensesWithReceipts.map((co, idx) => (
          <PrintReceiptPage
            key={co.id}
            cashOut={co}
            index={idx}
            totalReceipts={totalReceipts}
            periodLabel={report.periodLabel}
          />
        ))
      )}
    </div>
  );
}
