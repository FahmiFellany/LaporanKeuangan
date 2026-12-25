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
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
            3
          </span>
          3. Rekapitulasi Saldo Akhir
        </h2>
        <Link href="/sub-wallets" className="text-xs font-semibold text-amber-700 hover:underline">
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
                {formatRupiah(summary.totalCashIn)}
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
                - {formatRupiah(summary.totalCashOut)}
              </td>
            </tr>
            <tr className="bg-amber-50/40">
              <td className="px-5 py-3.5 font-semibold text-slate-800">
                Saldo Sisa dari Belanja (Sub-Wallet / E-Wallet & Panjar)
                {subWallets.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-2">
                    {subWallets.map((sw) => (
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
                + {formatRupiah(summary.totalSubWalletRemaining)}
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
                {formatRupiah(summary.finalBalance)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
