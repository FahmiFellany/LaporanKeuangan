"use client";

import { useState } from "react";
import { Landmark, X } from "lucide-react";
import { SOURCE_ACCOUNTS, formatDateInputValue, formatRupiah } from "@/lib/format";
import { compressReceiptImage } from "@/lib/imageCompression";
import type { CashInDTO } from "@/models/types";
import { financeApi } from "@/services/FinanceApiService";
import { useToast } from "@/views/common/ToastProvider";
import { ReceiptScannerBanner } from "@/views/modals/ReceiptScannerBanner";

interface CashInModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editingItem?: CashInDTO | null;
}

export function CashInModal({ open, onClose, onSaved, editingItem }: CashInModalProps) {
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
  const toast = useToast();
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

  const [scanning, setScanning] = useState(false);
  const [scanSummary, setScanSummary] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggleInitial = (checked: boolean) => {
    setIsInitialBalance(checked);
    if (checked && !description.trim()) {
      setDescription("Sisa Uang Sebelumnya (Saldo Awal)");
    }
  };

  const handleScanFile = async (file: File) => {
    setScanError(null);
    setScanSummary(null);
    setError(null);
    setScanning(true);

    try {
      const prepared = await compressReceiptImage(file);
      const result = await financeApi.scanReceipt(prepared.file);

      if (result.transactionDate) {
        setIsInitialBalance(false);
        setDate(result.transactionDate);
      }
      if (result.description) {
        setDescription(result.description);
      }
      if (result.sourceAccount) {
        setSourceAccount(result.sourceAccount);
      }
      if (result.amount > 0) {
        setAmount(String(result.amount));
      }

      const noteParts: string[] = [];
      if (result.merchantName && result.merchantName !== result.description) {
        noteParts.push(`Pengirim/Sumber: ${result.merchantName}`);
      }
      if (result.referenceNo) {
        noteParts.push(`Ref: ${result.referenceNo}`);
      }
      if (result.qrisRefNo) {
        noteParts.push(`QRIS/RRN: ${result.qrisRefNo}`);
      }
      if (noteParts.length > 0) {
        setNotes(noteParts.join(" • "));
      }

      const typeNotice =
        result.detectedType === "CASH_OUT"
          ? "Catatan: AI mendeteksi bukti ini mirip Pengeluaran. Form tetap diisi otomatis—silakan periksa ulang."
          : `Auto-fill berhasil (${result.modelUsed}). Silakan periksa kembali nominal & keterangan sebelum menyimpan.`;

      setScanSummary(typeNotice);
      if (result.detectedType === "CASH_OUT") {
        toast.info("Bukti terdeteksi mirip Pengeluaran, tapi kolom tetap diisi otomatis.");
      } else {
        toast.success("Data Dana Masuk berhasil diisi otomatis dari bukti transaksi.");
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memindai bukti transaksi dengan AI.";
      setScanError(message);
      toast.error(message);
    } finally {
      setScanning(false);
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
      await financeApi.saveCashIn(
        {
          isInitialBalance,
          date: isInitialBalance ? null : date,
          description: description.trim(),
          sourceAccount: sourceAccount.trim() || "Tunai",
          amount: parsedAmount,
          notes: notes.trim() || null,
        },
        editingItem?.id
      );
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan dana masuk.");
    } finally {
      setSubmitting(false);
    }
  };

  const numericAmount = Number(amount.replace(/[^\d]/g, "")) || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4">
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

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <ReceiptScannerBanner
            accent="emerald"
            subtitle="Unggah atau tarik bukti transfer masuk / top-up (JPG, PNG, WEBP, PDF) untuk auto-fill tanggal, sumber, dan nominal."
            scanning={scanning}
            scanSummary={scanSummary}
            scanError={scanError}
            onSelectFile={(file) => void handleScanFile(file)}
          />

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <div>
              <div className="text-sm font-semibold text-emerald-950">
                Sisa Uang Sebelumnya (Saldo Awal)
              </div>
              <div className="mt-0.5 text-xs text-emerald-700">
                Otomatis mengisi kolom tanggal dengan{" "}
                <code className="rounded bg-white px-1 font-bold">-</code> dan selalu tampil di
                baris pertama laporan.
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
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Tanggal</label>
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
              <p className="mt-1 text-xs font-medium tabular-nums text-emerald-700">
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
              disabled={submitting || scanning}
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
