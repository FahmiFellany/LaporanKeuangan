"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Calendar,
  Download,
  Eye,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Scale,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  CashInDTO,
  CashOutDTO,
  ReportResponseDTO,
  formatDateId,
  formatRupiah,
} from "@/lib/format";
import { CashInModal } from "@/components/CashInModal";
import { CashOutModal } from "@/components/CashOutModal";
import { ReceiptViewerModal } from "@/components/ReceiptViewerModal";

interface DashboardClientProps {
  initialData: ReportResponseDTO;
}

export function DashboardClient({ initialData }: DashboardClientProps) {
  const [data, setData] = useState<ReportResponseDTO>(initialData);
  const [startDate, setStartDate] = useState(initialData.startDate ?? "");
  const [endDate, setEndDate] = useState(initialData.endDate ?? "");
  const [loading, setLoading] = useState(false);

  // Modals
  const [cashInOpen, setCashInOpen] = useState(false);
  const [editingCashIn, setEditingCashIn] = useState<CashInDTO | null>(null);

  const [cashOutOpen, setCashOutOpen] = useState(false);
  const [editingCashOut, setEditingCashOut] = useState<CashOutDTO | null>(null);

  const [viewingCashOut, setViewingCashOut] = useState<CashOutDTO | null>(null);

  const fetchReport = useCallback(async (sDate: string, eDate: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (sDate) params.set("startDate", sDate);
      if (eDate) params.set("endDate", eDate);
      const query = params.toString() ? `?${params.toString()}` : "";
      const res = await fetch(`/api/report${query}`, { cache: "no-store" });
      if (res.ok) {
        const json: ReportResponseDTO = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleApplyFilter = (sDate: string, eDate: string) => {
    setStartDate(sDate);
    setEndDate(eDate);
    void fetchReport(sDate, eDate);
  };

  const handleResetFilter = () => {
    setStartDate("");
    setEndDate("");
    void fetchReport("", "");
  };

  const handleDeleteCashIn = async (item: CashInDTO) => {
    const confirmed = window.confirm(
      `Hapus pemasukan "${item.description}" sebesar ${formatRupiah(item.amount)}?`
    );
    if (!confirmed) return;
    const res = await fetch(`/api/cash-in/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      void fetchReport(startDate, endDate);
    }
  };

  const handleDeleteCashOut = async (item: CashOutDTO) => {
    const confirmed = window.confirm(
      `Hapus pengeluaran "${item.description}" sebesar ${formatRupiah(item.totalAmount)}?`
    );
    if (!confirmed) return;
    const res = await fetch(`/api/cash-out/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      void fetchReport(startDate, endDate);
    }
  };

  const totalReceipts = useMemo(
    () => data.cashOuts.filter((co) => Boolean(co.receipt)).length,
    [data.cashOuts]
  );

  const exportQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    const str = params.toString();
    return str ? `?${str}` : "";
  }, [startDate, endDate]);

  const subtotalAmountOnly = useMemo(
    () => data.cashOuts.reduce((sum, item) => sum + item.amount, 0),
    [data.cashOuts]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Toolbar: Filter Periode + Quick Actions + Export */}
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
              onChange={(e) => handleApplyFilter(e.target.value, endDate)}
              aria-label="Tanggal Mulai"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
            <span className="text-xs font-medium text-slate-400">s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleApplyFilter(startDate, e.target.value)}
              aria-label="Tanggal Akhir"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={handleResetFilter}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            {data.periodLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingCashIn(null);
              setCashInOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Dana Masuk
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingCashOut(null);
              setCashOutOpen(true);
            }}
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

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Dana Tersedia */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Dana Tersedia
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ArrowDownCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold tracking-tight tabular-nums text-slate-900">
            {formatRupiah(data.summary.totalCashIn)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {data.cashIns.length} entri dana masuk & saldo awal
          </div>
        </div>

        {/* Card 2: Total Pengeluaran */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Pengeluaran
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <ArrowUpCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold tracking-tight tabular-nums text-slate-900">
            {formatRupiah(data.summary.totalCashOut)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {data.cashOuts.length} transaksi • Admin: {formatRupiah(data.summary.totalAdminFee)}
          </div>
        </div>

        {/* Card 3: Saldo Sisa dari Belanja */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Saldo Sisa dari Belanja
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold tracking-tight tabular-nums text-amber-700">
            {formatRupiah(data.summary.totalSubWalletRemaining)}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
            <span>{data.subWallets.length} Sub-Wallet / E-Wallet</span>
            <Link
              href="/sub-wallets"
              className="font-semibold text-amber-700 hover:underline"
            >
              Kelola →
            </Link>
          </div>
        </div>

        {/* Card 4: Sisa Saldo Akhir */}
        <div className="rounded-2xl border border-slate-900 bg-slate-900 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Sisa Saldo Akhir
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-emerald-400">
              <Scale className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold tracking-tight tabular-nums text-white">
            {formatRupiah(data.summary.finalBalance)}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-300">
            Dana Tersedia − Pengeluaran + Sisa Belanja
          </div>
        </div>
      </div>

      {/* Full Report Preview Container (3 Sections in One Screen) */}
      <div
        className={`space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 ${
          loading ? "opacity-60 transition-opacity" : ""
        }`}
      >
        {/* Report Title Header */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              Pratinjau Laporan Keuangan Lengkap
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Periode: <strong className="text-slate-700">{data.periodLabel}</strong> • Klik baris pengeluaran untuk membuka audit & foto struk bukti transaksi.
            </p>
          </div>
          <div className="text-xs font-medium text-slate-500">
            Lampiran Bukti Terdata:{" "}
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-800">
              {totalReceipts} Bukti
            </span>
          </div>
        </div>

        {/* SECTION 1: 1. Ringkasan Dana Masuk */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 text-xs font-bold text-emerald-800">
                1
              </span>
              1. Ringkasan Dana Masuk
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingCashIn(null);
                setCashInOpen(true);
              }}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
            >
              + Tambah Dana Masuk
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="w-12 px-4 py-3 text-center">No</th>
                  <th className="w-36 px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Keterangan Pemasukan</th>
                  <th className="w-40 px-4 py-3">Sumber Dana</th>
                  <th className="w-40 px-4 py-3 text-right">Nominal</th>
                  <th className="w-24 px-4 py-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.cashIns.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Belum ada data dana masuk (Rp 0). Klik{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCashIn(null);
                          setCashInOpen(true);
                        }}
                        className="font-semibold text-emerald-600 hover:underline"
                      >
                        + Tambah Dana Masuk
                      </button>{" "}
                      untuk mencatat Saldo Awal atau pemasukan.
                    </td>
                  </tr>
                ) : (
                  data.cashIns.map((ci, index) => (
                    <tr key={ci.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 text-center text-xs font-medium text-slate-500">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                        {ci.isInitialBalance || !ci.date ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span>-</span>
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Saldo Awal
                            </span>
                          </span>
                        ) : (
                          formatDateId(ci.date, true)
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {ci.description}
                        </div>
                        {ci.notes && (
                          <div className="mt-0.5 text-xs text-slate-500">{ci.notes}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">
                        <span className="rounded-md bg-slate-100 px-2 py-1">
                          {ci.sourceAccount}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-emerald-700">
                        {formatRupiah(ci.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => {
                              setEditingCashIn(ci);
                              setCashInOpen(true);
                            }}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Hapus"
                            onClick={() => void handleDeleteCashIn(ci)}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-emerald-50/50">
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-3 text-right text-xs font-extrabold uppercase tracking-wider text-slate-700"
                  >
                    Total Dana Tersedia
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-extrabold tabular-nums text-emerald-800">
                    {formatRupiah(data.summary.totalCashIn)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* SECTION 2: 2. Rincian Pengeluaran */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-100 text-xs font-bold text-indigo-800">
                2
              </span>
              2. Rincian Pengeluaran
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingCashOut(null);
                setCashOutOpen(true);
              }}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-800 hover:underline"
            >
              + Catat Pengeluaran
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="w-12 px-4 py-3 text-center">No</th>
                  <th className="w-32 px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Keterangan & Kategori</th>
                  <th className="w-32 px-4 py-3 text-right">Nominal</th>
                  <th className="w-28 px-4 py-3 text-right">Admin</th>
                  <th className="w-36 px-4 py-3 text-right">Total</th>
                  <th className="w-32 px-4 py-3 text-center">Bukti</th>
                  <th className="w-28 px-4 py-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.cashOuts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Belum ada data pengeluaran (Rp 0). Klik{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCashOut(null);
                          setCashOutOpen(true);
                        }}
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        + Catat Pengeluaran
                      </button>{" "}
                      untuk menambahkan transaksi dan bukti struk.
                    </td>
                  </tr>
                ) : (
                  data.cashOuts.map((co, index) => (
                    <tr
                      key={co.id}
                      onClick={() => setViewingCashOut(co)}
                      className="cursor-pointer transition-colors hover:bg-indigo-50/40"
                    >
                      <td className="px-4 py-3 text-center text-xs font-medium text-slate-500">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                        {formatDateId(co.transactionDate, true)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {co.description}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                            {co.category}
                          </span>
                          {co.subWallet && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                              Sub-Wallet: {co.subWallet.name}
                            </span>
                          )}
                          {co.receipt?.merchantName && (
                            <span className="text-[11px] text-slate-500">
                              • {co.receipt.merchantName}
                            </span>
                          )}
                        </div>
                        {co.notes && (
                          <div className="mt-0.5 text-xs text-slate-500">{co.notes}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-medium tabular-nums text-slate-700">
                        {formatRupiah(co.amount)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs tabular-nums text-slate-500">
                        {co.adminFee > 0 ? formatRupiah(co.adminFee) : "-"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-rose-700">
                        {formatRupiah(co.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {co.receipt?.receiptNumber ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
                            Bukti {co.receipt.receiptNumber}/{totalReceipts}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td
                        className="px-4 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            title="Lihat Detail Audit & Bukti"
                            onClick={() => setViewingCashOut(co)}
                            className="rounded-md p-1.5 text-indigo-500 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => {
                              setEditingCashOut(co);
                              setCashOutOpen(true);
                            }}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Hapus"
                            onClick={() => void handleDeleteCashOut(co)}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-rose-50/50">
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-3 text-right text-xs font-extrabold uppercase tracking-wider text-slate-700"
                  >
                    Total Pengeluaran
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-bold tabular-nums text-slate-700">
                    {formatRupiah(subtotalAmountOnly)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-bold tabular-nums text-slate-600">
                    {formatRupiah(data.summary.totalAdminFee)}
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-extrabold tabular-nums text-rose-800">
                    {formatRupiah(data.summary.totalCashOut)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* SECTION 3: 3. Rekapitulasi Saldo Akhir */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
                3
              </span>
              3. Rekapitulasi Saldo Akhir
            </h2>
            <Link
              href="/sub-wallets"
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              Atur Rekonsiliasi Sub-Wallet →
            </Link>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-5 py-3.5 font-semibold text-slate-800">
                    Total Dana Tersedia
                    <div className="text-xs font-normal text-slate-500">
                      Akumulasi Saldo Awal & seluruh pemasukan pada periode laporan
                    </div>
                  </td>
                  <td className="w-48 px-5 py-3.5 text-right font-bold tabular-nums text-emerald-700">
                    {formatRupiah(data.summary.totalCashIn)}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-semibold text-slate-800">
                    Total Pengeluaran
                    <div className="text-xs font-normal text-slate-500">
                      Seluruh pengeluaran riil termasuk biaya admin yang digabung
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold tabular-nums text-rose-700">
                    - {formatRupiah(data.summary.totalCashOut)}
                  </td>
                </tr>
                <tr className="bg-amber-50/40">
                  <td className="px-5 py-3.5 font-semibold text-slate-800">
                    Saldo Sisa dari Belanja (Sub-Wallet / E-Wallet & Panjar)
                    {data.subWallets.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-2">
                        {data.subWallets.map((sw) => (
                          <span
                            key={sw.id}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-white px-2 py-0.5 text-[11px] font-medium text-amber-900 tabular-nums"
                          >
                            {sw.name}: <strong>{formatRupiah(sw.remainingBalance)}</strong>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs font-normal text-slate-500">
                        Belum ada sisa mengendap di e-wallet / panjar belanja
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold tabular-nums text-amber-700">
                    + {formatRupiah(data.summary.totalSubWalletRemaining)}
                  </td>
                </tr>
                <tr className="bg-slate-900 text-white">
                  <td className="px-5 py-4 text-sm font-extrabold uppercase tracking-wide">
                    Sisa Saldo Akhir (Tunai / Rekening)
                    <div className="mt-0.5 text-[11px] font-normal normal-case text-slate-300">
                      Rumus: Total Dana Tersedia − Total Pengeluaran + Saldo Sisa dari Belanja
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right text-lg font-extrabold tabular-nums text-emerald-400">
                    {formatRupiah(data.summary.finalBalance)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modals */}
      <CashInModal
        open={cashInOpen}
        editingItem={editingCashIn}
        onClose={() => {
          setCashInOpen(false);
          setEditingCashIn(null);
        }}
        onSaved={() => void fetchReport(startDate, endDate)}
      />

      <CashOutModal
        open={cashOutOpen}
        editingItem={editingCashOut}
        subWallets={data.subWallets}
        onClose={() => {
          setCashOutOpen(false);
          setEditingCashOut(null);
        }}
        onSaved={() => void fetchReport(startDate, endDate)}
      />

      <ReceiptViewerModal
        cashOut={viewingCashOut}
        totalReceipts={totalReceipts}
        onClose={() => setViewingCashOut(null)}
        onEdit={(item) => {
          setEditingCashOut(item);
          setCashOutOpen(true);
        }}
      />
    </div>
  );
}
