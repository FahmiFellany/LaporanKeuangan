"use client";

import { useRef } from "react";
import {
  Calendar,
  DatabaseBackup,
  Download,
  FileDown,
  FileSpreadsheet,
  Loader2,
  Plus,
  RotateCcw,
  Upload,
} from "lucide-react";
import { formatDateInputValue } from "@/lib/format";

interface DashboardToolbarProps {
  startDate: string;
  endDate: string;
  periodLabel: string;
  exportQuery: string;
  onFilterChange: (startDate: string, endDate: string) => void;
  onResetFilter: () => void;
  onAddCashIn: () => void;
  onAddCashOut: () => void;
  onRestoreBackupFile: (file: File) => void;
  onDownloadPdf: () => void;
  pdfGenerating?: boolean;
  pdfProgressText?: string;
}

function getPresetRanges() {
  const now = new Date();
  const today = formatDateInputValue(now);

  const dayOfWeek = (now.getDay() + 6) % 7; // Senin = 0
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  return [
    { label: "Semua", start: "", end: "" },
    { label: "Minggu Ini", start: formatDateInputValue(startOfWeek), end: today },
    { label: "Bulan Ini", start: formatDateInputValue(startOfMonth), end: today },
    {
      label: "Bulan Lalu",
      start: formatDateInputValue(startOfLastMonth),
      end: formatDateInputValue(endOfLastMonth),
    },
  ];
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
  onRestoreBackupFile,
  onDownloadPdf,
  pdfGenerating = false,
  pdfProgressText = "",
}: DashboardToolbarProps) {
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const presets = getPresetRanges();

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span>Periode</span>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 sm:hidden">
              {periodLabel}
            </span>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => onFilterChange(e.target.value, endDate)}
              aria-label="Tanggal Mulai"
              className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none sm:px-2.5"
            />
            <span className="text-center text-xs font-medium text-slate-400">s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => onFilterChange(startDate, e.target.value)}
              aria-label="Tanggal Akhir"
              className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none sm:px-2.5"
            />
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={onResetFilter}
                className="col-span-3 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 sm:col-span-1"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
          <span className="hidden rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 sm:inline-block">
            {periodLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={onAddCashIn}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 sm:px-3.5 sm:py-2"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="truncate">Dana Masuk</span>
          </button>

          <button
            type="button"
            onClick={onAddCashOut}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 sm:px-3.5 sm:py-2"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="truncate">Pengeluaran</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[11px] font-semibold text-slate-400">Preset:</span>
          {presets.map((preset) => {
            const isActive = startDate === preset.start && endDate === preset.end;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onFilterChange(preset.start, preset.end)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <a
            href={`/api/export/csv${exportQuery}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </a>
          <a
            href={`/api/export/excel${exportQuery}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            Excel
          </a>
          <a
            href="/api/backup"
            title="Unduh Backup Lengkap JSON"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <DatabaseBackup className="h-3.5 w-3.5 text-indigo-600" />
            Backup
          </a>
          <button
            type="button"
            title="Restore Data dari File Backup JSON"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5 text-amber-600" />
            Restore
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onRestoreBackupFile(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={pdfGenerating}
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {pdfGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{pdfProgressText || "Menyiapkan PDF..."}</span>
              </>
            ) : (
              <>
                <FileDown className="h-3.5 w-3.5" />
                <span>Simpan PDF</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
