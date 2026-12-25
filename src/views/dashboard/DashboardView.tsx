"use client";

import { useCallback, useMemo, useState } from "react";
import { Filter, Search, X } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { downloadReceiptsPdf } from "@/lib/pdfReceiptGenerator";
import type { CashInDTO, CashOutDTO, ReportResponseDTO } from "@/models/types";
import { financeApi } from "@/services/FinanceApiService";
import { ConfirmDialog } from "@/views/common/ConfirmDialog";
import { useToast } from "@/views/common/ToastProvider";
import { CategoryBreakdownCard } from "@/views/dashboard/CategoryBreakdownCard";
import { DashboardToolbar } from "@/views/dashboard/DashboardToolbar";
import { SummaryCards } from "@/views/dashboard/SummaryCards";
import { CashInSection } from "@/views/dashboard/CashInSection";
import { CashOutSection } from "@/views/dashboard/CashOutSection";
import { FinalBalanceSection } from "@/views/dashboard/FinalBalanceSection";
import { CashInModal } from "@/views/modals/CashInModal";
import { CashOutModal } from "@/views/modals/CashOutModal";
import { ReceiptViewerModal } from "@/views/modals/ReceiptViewerModal";

interface DashboardViewProps {
  initialData: ReportResponseDTO;
}

type PendingAction =
  | { type: "delete-cash-in"; item: CashInDTO }
  | { type: "delete-cash-out"; item: CashOutDTO }
  | {
      type: "restore-backup";
      payload: unknown;
      summaryText: string;
    };

export function DashboardView({ initialData }: DashboardViewProps) {
  const toast = useToast();
  const [data, setData] = useState<ReportResponseDTO>(initialData);
  const [startDate, setStartDate] = useState(initialData.startDate ?? "");
  const [endDate, setEndDate] = useState(initialData.endDate ?? "");
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [cashInOpen, setCashInOpen] = useState(false);
  const [editingCashIn, setEditingCashIn] = useState<CashInDTO | null>(null);
  const [cashOutOpen, setCashOutOpen] = useState(false);
  const [editingCashOut, setEditingCashOut] = useState<CashOutDTO | null>(null);
  const [viewingCashOut, setViewingCashOut] = useState<CashOutDTO | null>(null);

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfProgressText, setPdfProgressText] = useState("");

  const refreshReport = useCallback(
    async (sDate: string, eDate: string) => {
      setLoading(true);
      try {
        const next = await financeApi.getReport(sDate, eDate);
        setData(next);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Gagal memuat data laporan.");
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  const handleFilterChange = (sDate: string, eDate: string) => {
    setStartDate(sDate);
    setEndDate(eDate);
    void refreshReport(sDate, eDate);
  };

  const handleResetFilter = () => handleFilterChange("", "");

  const handleDownloadPdf = async () => {
    const count = data.cashOuts.filter((co) => Boolean(co.receipt)).length;
    if (count === 0) {
      toast.error("Belum ada bukti struk pada periode ini untuk disimpan ke PDF.");
      return;
    }

    setPdfGenerating(true);
    setPdfProgressText(`Menyiapkan (0/${count})...`);
    try {
      const result = await downloadReceiptsPdf(data.cashOuts, data.periodLabel, (curr, total) => {
        setPdfProgressText(`Membuat PDF (${curr}/${total})...`);
      });
      if (!result.exported) {
        toast.error("Belum ada bukti struk pada periode ini untuk disimpan ke PDF.");
        return;
      }
      toast.success(`Berhasil mengunduh ${result.filename} (${result.count} halaman bukti).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat file PDF bukti struk.");
    } finally {
      setPdfGenerating(false);
      setPdfProgressText("");
    }
  };

  const handleRestoreFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        data?: {
          cashIns?: unknown[];
          cashOuts?: unknown[];
          subWallets?: unknown[];
          uploadedFiles?: unknown[];
        };
      };
      if (
        !parsed?.data ||
        !Array.isArray(parsed.data.cashIns) ||
        !Array.isArray(parsed.data.cashOuts) ||
        !Array.isArray(parsed.data.subWallets)
      ) {
        toast.error("File JSON tidak sesuai format backup ERP Laporan Keuangan.");
        return;
      }

      const summaryText = `${parsed.data.cashIns.length} dana masuk, ${parsed.data.cashOuts.length} pengeluaran, ${parsed.data.subWallets.length} sub-wallet, dan ${parsed.data.uploadedFiles?.length ?? 0} file bukti`;
      setPendingAction({ type: "restore-backup", payload: parsed, summaryText });
    } catch {
      toast.error("Gagal membaca file backup JSON. Pastikan file tidak rusak.");
    }
  };

  const executePendingAction = async () => {
    if (!pendingAction) return;
    setConfirmLoading(true);
    try {
      if (pendingAction.type === "delete-cash-in") {
        await financeApi.deleteCashIn(pendingAction.item.id);
        toast.success(`Pemasukan "${pendingAction.item.description}" berhasil dihapus.`);
      } else if (pendingAction.type === "delete-cash-out") {
        await financeApi.deleteCashOut(pendingAction.item.id);
        toast.success(`Pengeluaran "${pendingAction.item.description}" berhasil dihapus.`);
      } else if (pendingAction.type === "restore-backup") {
        const res = await financeApi.restoreBackup(pendingAction.payload);
        toast.success(
          `Backup berhasil dipulihkan (${res.restored.cashIns} masuk, ${res.restored.cashOuts} keluar, ${res.restored.subWallets} sub-wallet).`
        );
      }
      setPendingAction(null);
      await refreshReport(startDate, endDate);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memproses aksi.");
    } finally {
      setConfirmLoading(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const co of data.cashOuts) {
      if (co.category) set.add(co.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [data.cashOuts]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isLocalFiltered = Boolean(normalizedQuery || categoryFilter);

  const filteredCashIns = useMemo(() => {
    if (!normalizedQuery) return data.cashIns;
    return data.cashIns.filter((ci) =>
      [ci.description, ci.sourceAccount, ci.notes ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [data.cashIns, normalizedQuery]);

  const filteredCashOuts = useMemo(() => {
    return data.cashOuts.filter((co) => {
      if (categoryFilter && co.category !== categoryFilter) return false;
      if (!normalizedQuery) return true;
      return [
        co.description,
        co.category,
        co.notes ?? "",
        co.subWallet?.name ?? "",
        co.receipt?.merchantName ?? "",
        co.receipt?.referenceNo ?? "",
        co.receipt?.sourceAccount ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [data.cashOuts, categoryFilter, normalizedQuery]);

  const filteredCashInTotal = useMemo(
    () => filteredCashIns.reduce((sum, item) => sum + item.amount, 0),
    [filteredCashIns]
  );

  const filteredCashOutTotal = useMemo(
    () => filteredCashOuts.reduce((sum, item) => sum + item.totalAmount, 0),
    [filteredCashOuts]
  );

  const filteredAdminFeeTotal = useMemo(
    () => filteredCashOuts.reduce((sum, item) => sum + item.adminFee, 0),
    [filteredCashOuts]
  );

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

  const dialogConfig = useMemo(() => {
    if (!pendingAction) return null;
    if (pendingAction.type === "delete-cash-in") {
      return {
        title: "Hapus Dana Masuk?",
        description: `Pemasukan "${pendingAction.item.description}" sebesar ${formatRupiah(pendingAction.item.amount)} akan dihapus permanen dari laporan.`,
        confirmLabel: "Ya, Hapus",
        variant: "danger" as const,
      };
    }
    if (pendingAction.type === "delete-cash-out") {
      return {
        title: "Hapus Pengeluaran?",
        description: `Pengeluaran "${pendingAction.item.description}" sebesar ${formatRupiah(pendingAction.item.totalAmount)} beserta bukti struknya akan dihapus permanen.`,
        confirmLabel: "Ya, Hapus",
        variant: "danger" as const,
      };
    }
    return {
      title: "Restore Backup JSON?",
      description: `Seluruh data saat ini akan diganti dengan isi backup (${pendingAction.summaryText}). Pastikan kamu sudah mencadangkan data penting sebelumnya.`,
      confirmLabel: "Ya, Restore Data",
      variant: "warning" as const,
    };
  }, [pendingAction]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <DashboardToolbar
        startDate={startDate}
        endDate={endDate}
        periodLabel={data.periodLabel}
        exportQuery={exportQuery}
        onFilterChange={handleFilterChange}
        onResetFilter={handleResetFilter}
        onAddCashIn={() => {
          setEditingCashIn(null);
          setCashInOpen(true);
        }}
        onAddCashOut={() => {
          setEditingCashOut(null);
          setCashOutOpen(true);
        }}
        onRestoreBackupFile={(file) => void handleRestoreFile(file)}
        onDownloadPdf={() => void handleDownloadPdf()}
        pdfGenerating={pdfGenerating}
        pdfProgressText={pdfProgressText}
      />

      <SummaryCards
        summary={data.summary}
        cashInCount={data.cashIns.length}
        cashOutCount={data.cashOuts.length}
        subWalletCount={data.subWallets.length}
      />

      <CategoryBreakdownCard
        items={data.cashOuts}
        activeCategory={categoryFilter}
        onSelectCategory={setCategoryFilter}
      />

      <div
        className={`space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 ${
          loading ? "opacity-60 transition-opacity" : ""
        }`}
      >
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              Pratinjau Laporan Keuangan Lengkap
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Periode: <strong className="text-slate-700">{data.periodLabel}</strong> • Lampiran:{" "}
              <strong className="text-slate-700">{totalReceipts} Bukti</strong> • Klik baris
              pengeluaran untuk membuka audit & foto struk.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[210px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari keterangan, merchant, ref..."
                aria-label="Cari transaksi"
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-7 pl-8 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {categories.length > 0 && (
              <div className="relative flex items-center">
                <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter kategori pengeluaran"
                  className="rounded-lg border border-slate-300 bg-white py-1.5 pr-7 pl-8 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Semua Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isLocalFiltered && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("");
                }}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                Bersihkan Filter
              </button>
            )}
          </div>
        </div>

        <CashInSection
          items={filteredCashIns}
          totalCashIn={isLocalFiltered ? filteredCashInTotal : data.summary.totalCashIn}
          onAdd={() => {
            setEditingCashIn(null);
            setCashInOpen(true);
          }}
          onEdit={(item) => {
            setEditingCashIn(item);
            setCashInOpen(true);
          }}
          onDelete={(item) => setPendingAction({ type: "delete-cash-in", item })}
        />

        <CashOutSection
          items={filteredCashOuts}
          totalAdminFee={isLocalFiltered ? filteredAdminFeeTotal : data.summary.totalAdminFee}
          totalCashOut={isLocalFiltered ? filteredCashOutTotal : data.summary.totalCashOut}
          totalReceipts={totalReceipts}
          onAdd={() => {
            setEditingCashOut(null);
            setCashOutOpen(true);
          }}
          onView={(item) => setViewingCashOut(item)}
          onEdit={(item) => {
            setEditingCashOut(item);
            setCashOutOpen(true);
          }}
          onDelete={(item) => setPendingAction({ type: "delete-cash-out", item })}
        />

        <FinalBalanceSection summary={data.summary} subWallets={data.subWallets} />
      </div>

      <CashInModal
        open={cashInOpen}
        editingItem={editingCashIn}
        onClose={() => {
          setCashInOpen(false);
          setEditingCashIn(null);
        }}
        onSaved={() => {
          toast.success(
            editingCashIn ? "Dana masuk berhasil diperbarui." : "Dana masuk berhasil dicatat."
          );
          void refreshReport(startDate, endDate);
        }}
      />

      <CashOutModal
        open={cashOutOpen}
        editingItem={editingCashOut}
        subWallets={data.subWallets}
        onClose={() => {
          setCashOutOpen(false);
          setEditingCashOut(null);
        }}
        onSaved={() => {
          toast.success(
            editingCashOut ? "Pengeluaran berhasil diperbarui." : "Pengeluaran berhasil dicatat."
          );
          void refreshReport(startDate, endDate);
        }}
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

      <ConfirmDialog
        open={Boolean(dialogConfig)}
        title={dialogConfig?.title ?? ""}
        description={dialogConfig?.description ?? ""}
        confirmLabel={dialogConfig?.confirmLabel}
        variant={dialogConfig?.variant}
        loading={confirmLoading}
        onConfirm={() => void executePendingAction()}
        onCancel={() => {
          if (!confirmLoading) setPendingAction(null);
        }}
      />
    </div>
  );
}
