import { formatDateId } from "@/lib/format";
import { reportModel } from "@/models/ReportModel";
import { PrintToolbar } from "@/views/print/PrintToolbar";
import { PrintReportSummary } from "@/views/print/PrintReportSummary";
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
  const printedAt = formatDateId(new Date());

  return (
    <div className="mx-auto max-w-[220mm] px-4 py-6 print:max-w-none print:p-0">
      <PrintToolbar
        initialStartDate={startDate}
        initialEndDate={endDate}
        receiptCount={totalReceipts}
      />

      <PrintReportSummary
        report={report}
        totalReceipts={totalReceipts}
        printedAt={printedAt}
      />

      {expensesWithReceipts.map((co) => (
        <PrintReceiptPage
          key={co.id}
          cashOut={co}
          totalReceipts={totalReceipts}
          periodLabel={report.periodLabel}
        />
      ))}
    </div>
  );
}
