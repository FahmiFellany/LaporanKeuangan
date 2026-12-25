"use client";

import Link from "next/link";
import { ArrowDownCircle, ArrowUpCircle, Scale, Wallet } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { ReportSummaryDTO } from "@/models/types";

interface SummaryCardsProps {
  summary: ReportSummaryDTO;
  cashInCount: number;
  cashOutCount: number;
  subWalletCount: number;
}

export function SummaryCards({
  summary,
  cashInCount,
  cashOutCount,
  subWalletCount,
}: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
          {formatRupiah(summary.totalCashIn)}
        </div>
        <div className="mt-1.5 text-xs text-slate-500">
          {cashInCount} entri dana masuk & saldo awal
        </div>
      </div>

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
          {formatRupiah(summary.totalCashOut)}
        </div>
        <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
          {cashOutCount} transaksi • Admin: {formatRupiah(summary.totalAdminFee)}
        </div>
      </div>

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
          {formatRupiah(summary.totalSubWalletRemaining)}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
          <span>{subWalletCount} Sub-Wallet / E-Wallet</span>
          <Link href="/sub-wallets" className="font-semibold text-amber-700 hover:underline">
            Kelola →
          </Link>
        </div>
      </div>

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
          {formatRupiah(summary.finalBalance)}
        </div>
        <div className="mt-1.5 text-[11px] text-slate-300">
          Dana Tersedia − Pengeluaran + Sisa Belanja
        </div>
      </div>
    </div>
  );
}
