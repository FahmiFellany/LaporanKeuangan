"use client";

import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, ScanLine, Sparkles } from "lucide-react";

interface ReceiptScannerBannerProps {
  accent?: "emerald" | "indigo";
  subtitle: string;
  scanning: boolean;
  scanSummary: string | null;
  scanError: string | null;
  onSelectFile: (file: File) => void;
}

export function ReceiptScannerBanner({
  accent = "indigo",
  subtitle,
  scanning,
  scanSummary,
  scanError,
  onSelectFile,
}: ReceiptScannerBannerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const isEmerald = accent === "emerald";
  const boxStyle = dragOver
    ? isEmerald
      ? "border-emerald-500 bg-emerald-50"
      : "border-indigo-500 bg-indigo-50"
    : isEmerald
      ? "border-emerald-200 bg-gradient-to-r from-emerald-50/80 to-teal-50/50"
      : "border-indigo-200 bg-gradient-to-r from-indigo-50/80 to-sky-50/50";

  const buttonStyle = isEmerald
    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
    : "bg-indigo-600 hover:bg-indigo-700 text-white";

  const badgeStyle = isEmerald
    ? "bg-emerald-100 text-emerald-700"
    : "bg-indigo-100 text-indigo-700";

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (scanning) return;
    const file = e.dataTransfer.files?.[0];
    if (file) onSelectFile(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!scanning) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`rounded-xl border border-dashed p-3.5 transition-colors ${boxStyle}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${badgeStyle}`}
          >
            {scanning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <span>Scan Struk Otomatis (AI)</span>
              <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                Gemini 2.5
              </span>
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
              {scanning
                ? "AI sedang membaca gambar/PDF dan mengisi kolom formulir secara otomatis..."
                : subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={scanning}
          onClick={() => inputRef.current?.click()}
          className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-xs transition-colors disabled:opacity-60 ${buttonStyle}`}
        >
          {scanning ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Memindai...
            </>
          ) : (
            <>
              <ScanLine className="h-3.5 w-3.5" />
              Scan Struk / PDF
            </>
          )}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onSelectFile(file);
            e.target.value = "";
          }}
        />
      </div>

      {scanSummary && !scanning && (
        <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-emerald-200 bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{scanSummary}</span>
        </div>
      )}

      {scanError && !scanning && (
        <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium text-rose-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
          <span>{scanError}</span>
        </div>
      )}
    </div>
  );
}
