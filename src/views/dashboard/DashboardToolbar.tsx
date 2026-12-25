"use client";

import Link from "next/link";
import { Calendar, Download, FileSpreadsheet, Plus, Printer, RotateCcw } from "lucide-react";

interface DashboardToolbarProps {
  startDate: string;
  endDate: string;
  periodLabel: string;
  exportQuery: string;
  onFilterChange: (startDate: string, endDate: string) => void;
  onResetFilter: () => void;
  onAddCashIn: () => void;
  onAddCashOut: () => void;
}

export function DashboardToolbar({
  startDate,
  endDate,
  periodLabel,
  exportQuery,
  onFilterChange,
  onResetFilter,
  onAddCashIn,
  onAddCashOut,
}: DashboardToolbarProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Calendar className="h-4 w-4 text-slate-400" />
          <span>Periode Laporan</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => onFilterChange(e.target.value, endDate)}
            aria-label="Tanggal Mulai"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          />
          <span className="text-xs font-medium text-slate-400">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => onFilterChange(startDate, e.target.value)}
            aria-label="Tanggal Akhir"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={onResetFilter}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
          {periodLabel}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onAddCashIn}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Dana Masuk
        </button>

        <button
          type="button"
          onClick={onAddCashOut}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Catat Pengeluaran
        </button>

        <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />

        <a
          href={`/api/export/csv${exportQuery}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          CSV
        </a>
        <a
          href={`/api/export/excel${exportQuery}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
          Excel
        </a>
        <Link
          href={`/print${exportQuery}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Printer className="h-3.5 w-3.5" />
          Cetak / PDF Buku Bukti
        </Link>
      </div>
    </div>
  );
}
