"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { SubWalletDTO } from "@/models/types";
import { financeApi } from "@/services/FinanceApiService";

interface SubWalletFormModalProps {
  open: boolean;
  editing: SubWalletDTO | null;
  onClose: () => void;
  onSaved: () => void;
}

export function SubWalletFormModal({
  open,
  editing,
  onClose,
  onSaved,
}: SubWalletFormModalProps) {
  if (!open) return null;

  return (
    <SubWalletFormContent
      key={editing?.id ?? "new-sub-wallet"}
      editing={editing}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function SubWalletFormContent({
  editing,
  onClose,
  onSaved,
}: Omit<SubWalletFormModalProps, "open">) {
  const [name, setName] = useState(editing?.name ?? "");
  const [allocatedAmount, setAllocatedAmount] = useState(
    editing ? String(editing.allocatedAmount) : "0"
  );
  const [usedAmount, setUsedAmount] = useState(editing ? String(editing.usedAmount) : "0");
  const [adminFeeAmount, setAdminFeeAmount] = useState(
    editing ? String(editing.adminFeeAmount) : "0"
  );
  const [refundedAmount, setRefundedAmount] = useState(
    editing ? String(editing.refundedAmount) : "0"
  );
  const [status, setStatus] = useState<"Aktif" | "Selesai">(
    editing?.status === "Selesai" ? "Selesai" : "Aktif"
  );
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const liveRemaining =
    (Number(allocatedAmount) || 0) -
    (Number(usedAmount) || 0) -
    (Number(adminFeeAmount) || 0) -
    (Number(refundedAmount) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Nama Sub-Wallet / Alokasi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      await financeApi.saveSubWallet(
        {
          name: name.trim(),
          allocatedAmount: Number(allocatedAmount) || 0,
          usedAmount: Number(usedAmount) || 0,
          adminFeeAmount: Number(adminFeeAmount) || 0,
          refundedAmount: Number(refundedAmount) || 0,
          status,
          notes: notes.trim() || null,
        },
        editing?.id
      );
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan Sub-Wallet");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            {editing ? "Edit Sub-Wallet" : "Tambah Sub-Wallet / Alokasi Dana"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Alokasi / E-Wallet
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Misal: Alokasi Tunai / OVO / ShopeePay"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "Aktif" | "Selesai")}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Aktif">Aktif</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Dana Dialokasikan / Top-up (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={allocatedAmount}
                onChange={(e) => setAllocatedAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Dana Terpakai Riil (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={usedAmount}
                onChange={(e) => setUsedAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Potongan Admin E-Wallet (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={adminFeeAmount}
                onChange={(e) => setAdminFeeAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Dikembalikan / Refund (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={refundedAmount}
                onChange={(e) => setRefundedAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <div>
              <div className="text-xs font-bold text-amber-900">
                Saldo Sisa Mengendap (Otomatis)
              </div>
              <div className="text-[11px] text-amber-700">
                Dialokasikan − Terpakai − Admin − Refund
              </div>
            </div>
            <div className="text-base font-extrabold tabular-nums text-amber-900">
              {formatRupiah(liveRemaining)}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Catatan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Riwayat top-up, keterangan belanja, atau rincian refund..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? "Menyimpan..." : "Simpan Sub-Wallet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
