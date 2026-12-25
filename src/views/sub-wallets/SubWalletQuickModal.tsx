"use client";

import { useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { SubWalletDTO } from "@/models/types";
import { financeApi } from "@/services/FinanceApiService";
import type { SubWalletQuickMode } from "@/views/sub-wallets/SubWalletCard";

interface SubWalletQuickModalProps {
  target: SubWalletDTO | null;
  mode: SubWalletQuickMode;
  onClose: () => void;
  onSaved: () => void;
}

export function SubWalletQuickModal({
  target,
  mode,
  onClose,
  onSaved,
}: SubWalletQuickModalProps) {
  if (!target) return null;

  return (
    <SubWalletQuickContent
      key={`${target.id}-${mode}`}
      target={target}
      mode={mode}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function SubWalletQuickContent({
  target,
  mode,
  onClose,
  onSaved,
}: {
  target: SubWalletDTO;
  mode: SubWalletQuickMode;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [amount, setAmount] = useState(
    mode === "refund" && target.remainingBalance > 0 ? String(target.remainingBalance) : ""
  );
  const [adminFee, setAdminFee] = useState("0");
  const [note, setNote] = useState("");
  const [autoCloseIfZero, setAutoCloseIfZero] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Math.round(Number(amount) || 0));
    const fee = Math.max(0, Math.round(Number(adminFee) || 0));
    if (amt <= 0 && fee <= 0) return;

    const labelMap: Record<SubWalletQuickMode, string> = {
      allocate: `Top-up/Alokasi +${formatRupiah(amt)}`,
      use: `Pemakaian Riil ${formatRupiah(amt)}${fee > 0 ? ` (+Admin ${formatRupiah(fee)})` : ""}`,
      refund: `Refund ke Rekening ${formatRupiah(amt)}`,
    };
    const appendNote = note.trim() ? `[${labelMap[mode]}] ${note.trim()}` : "";

    setSubmitting(true);
    try {
      await financeApi.saveSubWallet(
        {
          action: mode,
          amount: amt,
          adminFee: fee,
          appendNote,
          autoCloseIfZero: mode === "refund" ? autoCloseIfZero : false,
        },
        target.id
      );
      onSaved();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
              <ArrowUpRight className="h-4 w-4 text-indigo-600" />
              {mode === "allocate" && "Tambah Top-up / Alokasi"}
              {mode === "use" && "Catat Pemakaian Riil"}
              {mode === "refund" && "Catat Refund ke Rekening Utama"}
            </h2>
            <p className="text-xs text-slate-500">
              {target.name} • Sisa saat ini: <strong>{formatRupiah(target.remainingBalance)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {mode === "allocate" && "Nominal Top-up / Alokasi Baru (Rp)"}
              {mode === "use" && "Nominal Pemakaian Riil (Rp)"}
              {mode === "refund" && "Nominal Dikembalikan ke Rekening Utama (Rp)"}
            </label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold tabular-nums text-slate-900"
            />
          </div>

          {mode === "use" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Potongan Admin E-Wallet (Rp, opsional)
              </label>
              <input
                type="number"
                min={0}
                value={adminFee}
                onChange={(e) => setAdminFee(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900"
              />
            </div>
          )}

          {mode === "refund" && (
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              <input
                type="checkbox"
                checked={autoCloseIfZero}
                onChange={(e) => setAutoCloseIfZero(e.target.checked)}
                className="h-4 w-4 rounded border-emerald-400 text-emerald-600"
              />
              Otomatis ubah status menjadi &quot;Selesai&quot; jika sisa menjadi Rp 0
            </label>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Catatan Log (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Misal: Top-up tahap 2 via Bank Mandiri"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? "Menyimpan..." : "Simpan Mutasi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
