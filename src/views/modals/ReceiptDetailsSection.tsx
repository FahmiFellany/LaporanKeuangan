"use client";

import { useRef, useState } from "react";
import { ChevronDown, ChevronUp, FileText, UploadCloud } from "lucide-react";
import {
  SOURCE_ACCOUNTS,
  TRANSACTION_TYPES,
  getDisplayFileUrl,
  isPdfUrl,
} from "@/lib/format";
import {
  DraftReceiptItem,
  ReceiptItemsEditor,
} from "@/views/modals/ReceiptItemsEditor";

export interface ReceiptFormState {
  transactionType: string;
  merchantName: string;
  merchantLocation: string;
  sourceAccount: string;
  referenceNo: string;
  qrisRefNo: string;
  items: DraftReceiptItem[];
  fileUrl: string | null;
}

interface ReceiptDetailsSectionProps {
  expanded: boolean;
  onToggle: () => void;
  value: ReceiptFormState;
  onChange: (next: ReceiptFormState) => void;
  uploading: boolean;
  onUploadFile: (file: File) => void;
  onApplyItemsTotal: (total: number) => void;
}

export function ReceiptDetailsSection({
  expanded,
  onToggle,
  value,
  onChange,
  uploading,
  onUploadFile,
  onApplyItemsTotal,
}: ReceiptDetailsSectionProps) {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const displayPreviewUrl = getDisplayFileUrl(value.fileUrl);

  const patch = (partial: Partial<ReceiptFormState>) => onChange({ ...value, ...partial });

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadFile(file);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-left transition-colors hover:bg-slate-100"
      >
        <div>
          <div className="text-sm font-bold text-slate-900">
            Detail Struk & Upload Bukti (Opsional)
          </div>
          <div className="text-xs text-slate-500">
            Jenis transaksi, merchant, no. referensi, rincian item, dan lampiran gambar/PDF
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-5 w-5 text-slate-500" />
        ) : (
          <ChevronDown className="h-5 w-5 text-slate-500" />
        )}
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-slate-200 bg-white p-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Jenis Transaksi
              </label>
              <select
                value={value.transactionType}
                onChange={(e) => patch({ transactionType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {TRANSACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Sumber Dana
              </label>
              <input
                list="receipt-source-accounts"
                value={value.sourceAccount}
                onChange={(e) => patch({ sourceAccount: e.target.value })}
                placeholder="Bank Mandiri / ShopeePay / OVO"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              <datalist id="receipt-source-accounts">
                {SOURCE_ACCOUNTS.map((acc) => (
                  <option key={acc} value={acc} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Penerima / Merchant / Penyedia Jasa
              </label>
              <input
                type="text"
                value={value.merchantName}
                onChange={(e) => patch({ merchantName: e.target.value })}
                placeholder="Misal: Indomaret / Tokopedia / PLN"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Kota / Lokasi (Opsional)
              </label>
              <input
                type="text"
                value={value.merchantLocation}
                onChange={(e) => patch({ merchantLocation: e.target.value })}
                placeholder="Misal: Jakarta Selatan / Bandung"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                No. Referensi / Nota / SN / RRN
              </label>
              <input
                type="text"
                value={value.referenceNo}
                onChange={(e) => patch({ referenceNo: e.target.value })}
                placeholder="Misal: 2026121900123456"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                No. Ref QRIS (Opsional)
              </label>
              <input
                type="text"
                value={value.qrisRefNo}
                onChange={(e) => patch({ qrisRefNo: e.target.value })}
                placeholder="Opsional untuk QR Bayar"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Upload Foto Struk / PDF Bukti (disimpan ke /public/uploads)
            </label>
            {!value.fileUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                  dragOver
                    ? "border-indigo-500 bg-indigo-50"
                    : "border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-slate-50"
                }`}
              >
                <UploadCloud className="mb-2 h-7 w-7 text-indigo-500" />
                <div className="text-xs font-semibold text-slate-700">
                  {uploading
                    ? "Mengunggah file bukti..."
                    : "Tarik & lepas file di sini, atau klik untuk memilih"}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Mendukung PNG, JPG, WEBP, atau PDF (Maks. 10 MB)
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadFile(file);
                    e.target.value = "";
                  }}
                />
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                <div className="flex items-center gap-3 overflow-hidden">
                  {isPdfUrl(value.fileUrl) ? (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                      <FileText className="h-6 w-6" />
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={displayPreviewUrl || ""}
                      alt="Preview struk"
                      className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-emerald-900">
                      File bukti terunggah
                    </div>
                    <div className="truncate font-mono text-[11px] text-emerald-700">
                      {value.fileUrl}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => patch({ fileUrl: null })}
                  className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Hapus
                </button>
              </div>
            )}
          </div>

          <ReceiptItemsEditor
            items={value.items}
            onChange={(items) => patch({ items })}
            onApplyTotalToAmount={onApplyItemsTotal}
          />
        </div>
      )}
    </div>
  );
}
