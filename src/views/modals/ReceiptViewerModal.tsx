"use client";

import { ExternalLink, FileText, Pencil, Receipt as ReceiptIcon, X } from "lucide-react";
import { formatDateId, getDisplayFileUrl, isPdfUrl } from "@/lib/format";
import type { CashOutDTO } from "@/models/types";
import { ReceiptAuditTable } from "@/views/modals/ReceiptAuditTable";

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
  const displayUrl = getDisplayFileUrl(receipt?.fileUrl);
  const isPdf = isPdfUrl(receipt?.fileUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-2 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3.5 sm:items-center sm:px-6 sm:py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <ReceiptIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">Audit Bukti Transaksi</h2>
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

        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          <div className="flex flex-col border-b border-slate-200 bg-slate-100/80 p-4 sm:p-5 lg:col-span-5 lg:border-r lg:border-b-0">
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
                  Klik tombol &quot;Edit&quot; di kanan atas untuk mengunggah foto struk atau
                  dokumen PDF bukti transaksi ini.
                </p>
              </div>
            )}
          </div>

          <ReceiptAuditTable cashOut={cashOut} />
        </div>
      </div>
    </div>
  );
}
