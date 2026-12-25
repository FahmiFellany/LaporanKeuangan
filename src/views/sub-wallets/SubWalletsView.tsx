"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Wallet } from "lucide-react";
import type { SubWalletDTO } from "@/models/types";
import { financeApi } from "@/services/FinanceApiService";
import { SubWalletSummaryGrid } from "@/views/sub-wallets/SubWalletSummaryGrid";
import { SubWalletCard, type SubWalletQuickMode } from "@/views/sub-wallets/SubWalletCard";
import { SubWalletFormModal } from "@/views/sub-wallets/SubWalletFormModal";
import { SubWalletQuickModal } from "@/views/sub-wallets/SubWalletQuickModal";

interface SubWalletsViewProps {
  initialItems: SubWalletDTO[];
}

export function SubWalletsView({ initialItems }: SubWalletsViewProps) {
  const [items, setItems] = useState<SubWalletDTO[]>(initialItems);
  const [loading, setLoading] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SubWalletDTO | null>(null);

  const [quickTarget, setQuickTarget] = useState<SubWalletDTO | null>(null);
  const [quickMode, setQuickMode] = useState<SubWalletQuickMode>("allocate");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const next = await financeApi.getSubWallets();
      setItems(next);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDelete = async (sw: SubWalletDTO) => {
    const confirmed = window.confirm(
      `Hapus Sub-Wallet "${sw.name}"? Saldo Sisa dari Belanja di Dashboard akan langsung menyesuaikan.`
    );
    if (!confirmed) return;
    await financeApi.deleteSubWallet(sw.id);
    void reload();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/"
            className="mb-1.5 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Dashboard Laporan
          </Link>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Rekonsiliasi Sub-Wallet, E-Wallet & Sisa Belanja
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Catat alokasi dana tunai / top-up bertahap ke OVO & ShopeePay, pemakaian riil, potongan
            admin, dan refund ke rekening utama. Total <strong>Saldo Sisa</strong> otomatis masuk ke
            kartu <em>Saldo Sisa dari Belanja</em> di Dashboard.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Sub-Wallet / Alokasi
        </button>
      </div>

      <SubWalletSummaryGrid items={items} />

      <div className={`space-y-4 ${loading ? "opacity-60" : ""}`}>
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Wallet className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-slate-800">
              Belum ada Sub-Wallet atau Alokasi Dana (Rp 0)
            </h2>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              Tambahkan kantong alokasi seperti <strong>Alokasi Tunai</strong>, <strong>OVO</strong>
              , atau <strong>ShopeePay</strong> untuk melacak dana panjar belanja, potongan admin,
              refund, dan sisa mengendap secara akurat.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" /> Buat Sub-Wallet Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {items.map((sw) => (
              <SubWalletCard
                key={sw.id}
                item={sw}
                onEdit={(target) => {
                  setEditing(target);
                  setFormOpen(true);
                }}
                onDelete={(target) => void handleDelete(target)}
                onQuickAction={(target, mode) => {
                  setQuickTarget(target);
                  setQuickMode(mode);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <SubWalletFormModal
        open={formOpen}
        editing={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSaved={() => void reload()}
      />

      <SubWalletQuickModal
        target={quickTarget}
        mode={quickMode}
        onClose={() => setQuickTarget(null)}
        onSaved={() => void reload()}
      />
    </div>
  );
}
