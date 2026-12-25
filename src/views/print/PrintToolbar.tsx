"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Download, FileSpreadsheet, Printer } from "lucide-react";

interface PrintToolbarProps {
  initialStartDate: string;
  initialEndDate: string;
  receiptCount: number;
}

export function PrintToolbar({
  initialStartDate,
  initialEndDate,
  receiptCount,
}: PrintToolbarProps) {
  const router = useRouter();
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);

  const applyFilter = (s: string, e: string) => {
    setStartDate(s);
    setEndDate(e);
    const params = new URLSearchParams();
    if (s) params.set("startDate", s);
    if (e) params.set("endDate", e);
    const q = params.toString();
    router.push(q ? `/print?${q}` : "/print");
  };

  const exportQuery = (() => {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    const q = params.toString();
    return q ? `?${q}` : "";
  })();

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:sticky sm:top-16 sm:z-20 sm:p-4 print:hidden lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-3">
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
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800"
          />
          <span className="text-xs text-slate-400">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => applyFilter(startDate, e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800"
          />
        </div>

        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
          1 Halaman Rekap + {receiptCount} Lampiran Bukti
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
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
        >
          <Printer className="h-4 w-4" />
          Cetak / Simpan PDF
        </button>
      </div>
    </div>
  );
}
