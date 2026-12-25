"use client";

import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import type { ReportSummaryDTO, SubWalletDTO } from "@/models/types";

interface FinalBalanceSectionProps {
  summary: ReportSummaryDTO;
  subWallets: SubWalletDTO[];
}

export function FinalBalanceSection({ summary, subWallets }: FinalBalanceSectionProps) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
            3
          </span>
          <span>Rekapitulasi Saldo Akhir</span>
        </h2>
        <Link href="/sub-wallets" className="text-xs font-semibold text-amber-700 hover:underline">
          Atur Sub-Wallet →
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200">
        <table className="w-full text-xs sm:text-sm">
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="px-3.5 py-3 font-semibold text-slate-800 sm:px-5 sm:py-3.5">
                Total Dana Tersedia
                <div className="text-[11px] font-normal text-slate-500 sm:text-xs">
                  Akumulasi Saldo Awal & seluruh pemasukan pada periode laporan
                </div>
              </td>
              <td className="whitespace-nowrap px-3.5 py-3 text-right font-bold tabular-nums text-emerald-700 sm:w-48 sm:px-5 sm:py-3.5">
                {formatRupiah(summary.totalCashIn)}
              </td>
            </tr>
            <tr>
              <td className="px-3.5 py-3 font-semibold text-slate-800 sm:px-5 sm:py-3.5">
                Total Pengeluaran
                <div className="text-[11px] font-normal text-slate-500 sm:text-xs">
                  Seluruh pengeluaran riil termasuk biaya admin yang digabung
                </div>
              </td>
              <td className="whitespace-nowrap px-3.5 py-3 text-right font-bold tabular-nums text-rose-700 sm:w-48 sm:px-5 sm:py-3.5">
                - {formatRupiah(summary.totalCashOut)}
              </td>
            </tr>
            <tr className="bg-amber-50/40">
              <td className="px-3.5 py-3 font-semibold text-slate-800 sm:px-5 sm:py-3.5">
                Saldo Sisa dari Belanja (Sub-Wallet / E-Wallet & Panjar)
                {subWallets.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {subWallets.map((sw) => (
                      <span
                        key={sw.id}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-white px-2 py-0.5 text-[11px] font-medium tabular-nums text-amber-900"
                      >
                        {sw.name}: <strong>{formatRupiah(sw.remainingBalance)}</strong>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] font-normal text-slate-500 sm:text-xs">
                    Belum ada sisa mengendap di e-wallet / panjar belanja
                  </div>
                )}
              </td>
              <td className="whitespace-nowrap px-3.5 py-3 text-right font-bold tabular-nums text-amber-700 sm:w-48 sm:px-5 sm:py-3.5">
                + {formatRupiah(summary.totalSubWalletRemaining)}
              </td>
            </tr>
            <tr className="bg-slate-900 text-white">
              <td className="px-3.5 py-3.5 text-xs font-extrabold uppercase tracking-wide sm:px-5 sm:py-4 sm:text-sm">
                Sisa Saldo Akhir (Tunai / Rekening)
                <div className="mt-0.5 text-[10px] font-normal normal-case text-slate-300 sm:text-[11px]">
                  Dana Tersedia − Pengeluaran + Sisa Belanja
                </div>
              </td>
              <td className="whitespace-nowrap px-3.5 py-3.5 text-right text-base font-extrabold tabular-nums text-emerald-400 sm:w-48 sm:px-5 sm:py-4 sm:text-lg">
                {formatRupiah(summary.finalBalance)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
