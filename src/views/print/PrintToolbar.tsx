"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Download,
  FileDown,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import { downloadReceiptsPdf } from "@/lib/pdfReceiptGenerator";
import type { CashOutDTO } from "@/models/types";
import { useToast } from "@/views/common/ToastProvider";

interface PrintToolbarProps {
  initialStartDate: string;
  initialEndDate: string;
  periodLabel: string;
  cashOuts: CashOutDTO[];
}

export function PrintToolbar({
  initialStartDate,
  initialEndDate,
  periodLabel,
  cashOuts,
}: PrintToolbarProps) {
  const router = useRouter();
  const toast = useToast();
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [generating, setGenerating] = useState(false);
  const [progressText, setProgressText] = useState("");

  const receiptCount = cashOuts.filter((co) => Boolean(co.receipt)).length;

  const applyFilter = (s: string, e: string) => {
    setStartDate(s);
    setEndDate(e);
    const params = new URLSearchParams();
    if (s) params.set("startDate", s);
    if (e) params.set("endDate", e);
    const q = params.toString();
    router.push(q ? `/print?${q}` : "/print");
  };

  const handleSavePdf = async () => {
    if (receiptCount === 0) {
      toast.error("Belum ada bukti struk pada periode ini untuk disimpan ke PDF.");
      return;
    }

    setGenerating(true);
    setProgressText(`Menyiapkan (0/${receiptCount})...`);
    try {
      const result = await downloadReceiptsPdf(cashOuts, periodLabel, (curr, total) => {
        setProgressText(`Membuat PDF (${curr}/${total})...`);
      });
      if (!result.exported) {
        toast.error("Belum ada bukti struk pada periode ini untuk disimpan ke PDF.");
        return;
      }
      toast.success(`Berhasil mengunduh ${result.filename} (${result.count} halaman bukti).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat file PDF bukti struk.");
    } finally {
      setGenerating(false);
      setProgressText("");
    }
  };

  const exportQuery = (() => {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    const q = params.toString();
    return q ? `?${q}` : "";
  })();

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:sticky sm:top-16 sm:z-20 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="h-4 w-4 text-slate-400" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => applyFilter(e.target.value, endDate)}
            aria-label="Tanggal Mulai"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800"
          />
          <span className="text-xs text-slate-400">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => applyFilter(startDate, e.target.value)}
            aria-label="Tanggal Akhir"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800"
          />
        </div>

        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
          {receiptCount} Halaman Bukti Struk (1 Bukti / A4)
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={`/api/export/csv${exportQuery}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" /> CSV
        </a>
        <a
          href={`/api/export/excel${exportQuery}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Excel
        </a>
        <button
          type="button"
          disabled={generating}
          onClick={() => void handleSavePdf()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-60"
        >
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{progressText || "Menyiapkan PDF..."}</span>
            </>
          ) : (
            <>
              <FileDown className="h-4 w-4" />
              <span>Simpan PDF</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
