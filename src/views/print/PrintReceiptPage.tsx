import { FileText } from "lucide-react";
import { formatDateId, formatRupiah, getDisplayFileUrl, isPdfUrl } from "@/lib/format";
import type { CashOutDTO } from "@/models/types";

interface PrintReceiptPageProps {
  cashOut: CashOutDTO;
  index: number;
  totalReceipts: number;
  periodLabel: string;
}

export function PrintReceiptPage({
  cashOut: co,
  index,
  totalReceipts,
  periodLabel,
}: PrintReceiptPageProps) {
  const receipt = co.receipt;
  if (!receipt) return null;

  const receiptNo = receipt.receiptNumber ?? index + 1;
  const fileSrc = getDisplayFileUrl(receipt.fileUrl);
  const pdf = isPdfUrl(receipt.fileUrl);

  return (
    <article className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      {/* Bagian Atas: Header Ringkas */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-900 pb-3">
        <h2 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
          Bukti {receiptNo} dari {totalReceipts}
          <span className="mx-2 font-normal text-slate-400">|</span>
          <span className="font-semibold text-slate-700">{formatDateId(co.transactionDate)}</span>
        </h2>
        <span className="text-xs font-medium text-slate-500">{periodLabel}</span>
      </header>

      {/* Bagian Tengah: Gambar Struk Utama (Proporsional & Berbingkai Tipis) */}
      <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-slate-300 bg-white p-3 sm:min-h-[460px] sm:p-4">
        {fileSrc ? (
          pdf ? (
            <div className="flex flex-col items-center justify-center p-6 text-center">
              <FileText className="mb-2 h-10 w-10 text-rose-500" />
              <div className="text-sm font-bold text-slate-800">Dokumen Lampiran PDF</div>
              <div className="mt-1 break-all font-mono text-xs text-slate-500">
                {receipt.fileUrl}
              </div>
              <a
                href={fileSrc}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                Buka Dokumen PDF
              </a>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fileSrc}
              alt={`Bukti ${receiptNo} — ${co.description}`}
              className="max-h-[540px] w-auto max-w-full rounded-lg object-contain"
            />
          )
        ) : (
          <div className="text-center text-xs italic text-slate-400">
            Belum ada foto struk yang diunggah untuk transaksi ini.
          </div>
        )}
      </div>

      {/* Bagian Bawah: Keterangan Ringkas */}
      <footer className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-xs sm:text-sm">
        <dl className="space-y-1.5">
          <div className="grid grid-cols-[110px_1fr] gap-2 sm:grid-cols-[130px_1fr]">
            <dt className="font-semibold text-slate-600">Keterangan</dt>
            <dd className="font-bold text-slate-900">: {co.description}</dd>
          </div>
          <div className="grid grid-cols-[110px_1fr] gap-2 sm:grid-cols-[130px_1fr]">
            <dt className="font-semibold text-slate-600">Total Nominal</dt>
            <dd className="font-extrabold tabular-nums text-rose-700">
              : {formatRupiah(co.totalAmount)}
            </dd>
          </div>
          {co.notes?.trim() && (
            <div className="grid grid-cols-[110px_1fr] gap-2 sm:grid-cols-[130px_1fr]">
              <dt className="font-semibold text-slate-600">Catatan</dt>
              <dd className="text-slate-700">: {co.notes}</dd>
            </div>
          )}
        </dl>
      </footer>
    </article>
  );
}
