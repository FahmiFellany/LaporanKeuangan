"use client";

import { useCallback, useMemo, useState } from "react";
import { formatRupiah } from "@/lib/format";
import type { CashInDTO, CashOutDTO, ReportResponseDTO } from "@/models/types";
import { financeApi } from "@/services/FinanceApiService";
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

export function DashboardView({ initialData }: DashboardViewProps) {
  const [data, setData] = useState<ReportResponseDTO>(initialData);
  const [startDate, setStartDate] = useState(initialData.startDate ?? "");
  const [endDate, setEndDate] = useState(initialData.endDate ?? "");
  const [loading, setLoading] = useState(false);

  const [cashInOpen, setCashInOpen] = useState(false);
  const [editingCashIn, setEditingCashIn] = useState<CashInDTO | null>(null);
  const [cashOutOpen, setCashOutOpen] = useState(false);
  const [editingCashOut, setEditingCashOut] = useState<CashOutDTO | null>(null);
  const [viewingCashOut, setViewingCashOut] = useState<CashOutDTO | null>(null);

  const refreshReport = useCallback(async (sDate: string, eDate: string) => {
    setLoading(true);
    try {
      const next = await financeApi.getReport(sDate, eDate);
      setData(next);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleFilterChange = (sDate: string, eDate: string) => {
    setStartDate(sDate);
    setEndDate(eDate);
    void refreshReport(sDate, eDate);
  };

  const handleResetFilter = () => handleFilterChange("", "");

  const handleDeleteCashIn = async (item: CashInDTO) => {
    if (!window.confirm(`Hapus pemasukan "${item.description}" (${formatRupiah(item.amount)})?`)) {
      return;
    }
    await financeApi.deleteCashIn(item.id);
    void refreshReport(startDate, endDate);
  };

  const handleDeleteCashOut = async (item: CashOutDTO) => {
    if (
      !window.confirm(`Hapus pengeluaran "${item.description}" (${formatRupiah(item.totalAmount)})?`)
    ) {
      return;
    }
    await financeApi.deleteCashOut(item.id);
    void refreshReport(startDate, endDate);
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
      />

      <SummaryCards
        summary={data.summary}
        cashInCount={data.cashIns.length}
        cashOutCount={data.cashOuts.length}
        subWalletCount={data.subWallets.length}
      />

      <div
        className={`space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 ${
          loading ? "opacity-60 transition-opacity" : ""
        }`}
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              Pratinjau Laporan Keuangan Lengkap
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Periode: <strong className="text-slate-700">{data.periodLabel}</strong> • Klik baris
              pengeluaran untuk membuka audit & foto struk bukti transaksi.
            </p>
          </div>
          <div className="text-xs font-medium text-slate-500">
            Lampiran Bukti Terdata:{" "}
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-800">
              {totalReceipts} Bukti
            </span>
          </div>
        </div>

        <CashInSection
          items={data.cashIns}
          totalCashIn={data.summary.totalCashIn}
          onAdd={() => {
            setEditingCashIn(null);
            setCashInOpen(true);
          }}
          onEdit={(item) => {
            setEditingCashIn(item);
            setCashInOpen(true);
          }}
          onDelete={(item) => void handleDeleteCashIn(item)}
        />

        <CashOutSection
          items={data.cashOuts}
          totalAdminFee={data.summary.totalAdminFee}
          totalCashOut={data.summary.totalCashOut}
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
          onDelete={(item) => void handleDeleteCashOut(item)}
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
        onSaved={() => void refreshReport(startDate, endDate)}
      />

      <CashOutModal
        open={cashOutOpen}
        editingItem={editingCashOut}
        subWallets={data.subWallets}
        onClose={() => {
          setCashOutOpen(false);
          setEditingCashOut(null);
        }}
        onSaved={() => void refreshReport(startDate, endDate)}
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
