"use client";

import { useState } from "react";
import { X, Landmark } from "lucide-react";
import {
  CashInDTO,
  SOURCE_ACCOUNTS,
  formatDateInputValue,
  formatRupiah,
} from "@/lib/format";

interface CashInModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editingItem?: CashInDTO | null;
}

export function CashInModal({
  open,
  onClose,
  onSaved,
  editingItem,
}: CashInModalProps) {
  if (!open) return null;

  return (
    <CashInModalContent
      key={editingItem?.id ?? "new-cash-in"}
      onClose={onClose}
      onSaved={onSaved}
      editingItem={editingItem}
    />
  );
}

function CashInModalContent({
  onClose,
  onSaved,
  editingItem,
}: Omit<CashInModalProps, "open">) {
  const [isInitialBalance, setIsInitialBalance] = useState(
    editingItem?.isInitialBalance ?? false
  );
  const [date, setDate] = useState(() =>
    editingItem?.date
      ? formatDateInputValue(editingItem.date)
      : formatDateInputValue(new Date())
  );
  const [description, setDescription] = useState(editingItem?.description ?? "");
  const [sourceAccount, setSourceAccount] = useState(
    editingItem?.sourceAccount ?? "Rekening Bank"
  );
  const [amount, setAmount] = useState(editingItem ? String(editingItem.amount) : "");
  const [notes, setNotes] = useState(editingItem?.notes ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggleInitial = (checked: boolean) => {
    setIsInitialBalance(checked);
    if (checked && !description.trim()) {
      setDescription("Sisa Uang Sebelumnya (Saldo Awal)");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedAmount = Number(amount.replace(/[^\d]/g, ""));
    if (!description.trim()) {
      setError("Keterangan pemasukan wajib diisi.");
      return;
    }
    if (!parsedAmount || parsedAmount <= 0) {
      setError("Nominal harus lebih dari Rp 0.");
      return;
    }

    setSubmitting(true);
    try {
      const url = editingItem ? `/api/cash-in/${editingItem.id}` : "/api/cash-in";
      const method = editingItem ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isInitialBalance,
          date: isInitialBalance ? null : date,
          description: description.trim(),
          sourceAccount: sourceAccount.trim() || "Tunai",
          amount: parsedAmount,
          notes: notes.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan dana masuk");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Terjadi kesalahan jaringan saat menyimpan.");
    } finally {
      setSubmitting(false);
    }
  };

  const numericAmount = Number(amount.replace(/[^\d]/g, "")) || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {editingItem ? "Edit Dana Masuk" : "Tambah Dana Masuk"}
              </h2>
              <p className="text-xs text-slate-500">
                Catat Saldo Awal atau pemasukan dana ke kas/rekening
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* Toggle Saldo Awal */}
          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <div>
              <div className="text-sm font-semibold text-emerald-950">
                Sisa Uang Sebelumnya (Saldo Awal)
              </div>
              <div className="mt-0.5 text-xs text-emerald-700">
                Otomatis mengisi kolom tanggal dengan <code className="rounded bg-white px-1 font-bold">-</code> dan selalu tampil di baris pertama laporan.
              </div>
            </div>
            <input
              type="checkbox"
              checked={isInitialBalance}
              onChange={(e) => handleToggleInitial(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Tanggal
              </label>
              {isInitialBalance ? (
                <input
                  type="text"
                  value="-"
                  disabled
                  className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-500"
                />
              ) : (
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Sumber / Rekening Tujuan
              </label>
              <input
                list="cash-in-accounts"
                value={sourceAccount}
                onChange={(e) => setSourceAccount(e.target.value)}
                placeholder="Tunai / Rekening Bank"
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <datalist id="cash-in-accounts">
                {SOURCE_ACCOUNTS.map((acc) => (
                  <option key={acc} value={acc} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Keterangan Pemasukan
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Misal: Transfer Dana Operasional / Sisa Uang Sebelumnya"
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Nominal (Rp)
            </label>
            <input
              type="number"
              min={1}
              step={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            {numericAmount > 0 && (
              <p className="mt-1 text-xs font-medium text-emerald-700 tabular-nums">
                Terbaca: {formatRupiah(numericAmount)}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Catatan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tambahan atau referensi transfer..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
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
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? "Menyimpan..." : editingItem ? "Simpan Perubahan" : "Simpan Dana Masuk"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
