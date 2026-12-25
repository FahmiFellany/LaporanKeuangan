"use client";

import { useState } from "react";
import { Receipt, X } from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  TRANSACTION_TYPES,
  formatDateInputValue,
  formatRupiah,
  parseReceiptItems,
} from "@/lib/format";
import { compressReceiptImage, formatFileSize } from "@/lib/imageCompression";
import type { CashOutDTO, SubWalletDTO } from "@/models/types";
import { financeApi } from "@/services/FinanceApiService";
import { useToast } from "@/views/common/ToastProvider";
import {
  ReceiptDetailsSection,
  type ReceiptFormState,
} from "@/views/modals/ReceiptDetailsSection";
import { ReceiptScannerBanner } from "@/views/modals/ReceiptScannerBanner";

interface CashOutModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  subWallets: SubWalletDTO[];
  editingItem?: CashOutDTO | null;
}

export function CashOutModal({
  open,
  onClose,
  onSaved,
  subWallets,
  editingItem,
}: CashOutModalProps) {
  if (!open) return null;

  return (
    <CashOutModalContent
      key={editingItem?.id ?? "new-cash-out"}
      onClose={onClose}
      onSaved={onSaved}
      subWallets={subWallets}
      editingItem={editingItem}
    />
  );
}

function buildInitialReceipt(editingItem?: CashOutDTO | null): ReceiptFormState {
  const parsed = parseReceiptItems(editingItem?.receipt?.itemsJson);
  return {
    transactionType: editingItem?.receipt?.transactionType ?? TRANSACTION_TYPES[0],
    merchantName: editingItem?.receipt?.merchantName ?? "",
    merchantLocation: editingItem?.receipt?.merchantLocation ?? "",
    sourceAccount: editingItem?.receipt?.sourceAccount ?? "Bank Mandiri",
    referenceNo: editingItem?.receipt?.referenceNo ?? "",
    qrisRefNo: editingItem?.receipt?.qrisRefNo ?? "",
    items: parsed.map((p) => ({
      name: p.name,
      qty: String(p.qty),
      unitPrice: String(p.unitPrice),
    })),
    fileUrl: editingItem?.receipt?.fileUrl ?? null,
  };
}

function CashOutModalContent({
  onClose,
  onSaved,
  subWallets,
  editingItem,
}: Omit<CashOutModalProps, "open">) {
  const [transactionDate, setTransactionDate] = useState(() =>
    editingItem
      ? formatDateInputValue(editingItem.transactionDate)
      : formatDateInputValue(new Date())
  );
  const [description, setDescription] = useState(editingItem?.description ?? "");
  const [category, setCategory] = useState<string>(
    editingItem?.category ?? EXPENSE_CATEGORIES[0]
  );
  const [amount, setAmount] = useState(editingItem ? String(editingItem.amount) : "");
  const [adminFee, setAdminFee] = useState(editingItem ? String(editingItem.adminFee) : "0");
  const [includeAdminInTotal, setIncludeAdminInTotal] = useState(
    editingItem?.includeAdminInTotal ?? true
  );
  const [notes, setNotes] = useState(editingItem?.notes ?? "");
  const [subWalletId, setSubWalletId] = useState(editingItem?.subWalletId ?? "");
  const [subWalletSyncMode, setSubWalletSyncMode] = useState<"none" | "allocate" | "use">("none");

  const [showReceipt, setShowReceipt] = useState(Boolean(editingItem?.receipt));
  const [receipt, setReceipt] = useState<ReceiptFormState>(() =>
    buildInitialReceipt(editingItem)
  );
  const toast = useToast();
  const [scanning, setScanning] = useState(false);
  const [scanSummary, setScanSummary] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numAmount = Math.max(0, Number(amount.replace(/[^\d]/g, "")) || 0);
  const numAdminFee = Math.max(0, Number(adminFee.replace(/[^\d]/g, "")) || 0);
  const computedTotal = includeAdminInTotal ? numAmount + numAdminFee : numAmount;

  const handleScanReceiptFile = async (file: File) => {
    setError(null);
    setScanError(null);
    setScanSummary(null);
    setScanning(true);

    try {
      const prepared = await compressReceiptImage(file);
      const [scanResult, uploadResult] = await Promise.allSettled([
        financeApi.scanReceipt(prepared.file),
        financeApi.uploadReceipt(prepared.file),
      ]);

      if (scanResult.status === "rejected") {
        throw scanResult.reason;
      }

      const data = scanResult.value;
      const uploadedUrl =
        uploadResult.status === "fulfilled" ? uploadResult.value.fileUrl : receipt.fileUrl;

      if (data.transactionDate) {
        setTransactionDate(data.transactionDate);
      }
      if (data.description) {
        setDescription(data.description);
      }
      if (data.category) {
        setCategory(data.category);
      }
      if (data.amount > 0) {
        setAmount(String(data.amount));
      }
      setAdminFee(String(data.adminFee ?? 0));

      setReceipt((prev) => ({
        ...prev,
        transactionType: data.transactionType || prev.transactionType,
        merchantName: data.merchantName || data.description || prev.merchantName,
        merchantLocation: data.merchantLocation ?? "",
        sourceAccount: data.sourceAccount || prev.sourceAccount,
        referenceNo: data.referenceNo ?? "",
        qrisRefNo: data.qrisRefNo ?? "",
        items:
          data.items.length > 0
            ? data.items.map((it) => ({
                name: it.name,
                qty: String(it.qty),
                unitPrice: String(it.price),
              }))
            : prev.items,
        fileUrl: uploadedUrl ?? prev.fileUrl,
      }));
      setShowReceipt(true);

      const detailsCount = data.items.length;
      const summary =
        data.detectedType === "CASH_IN"
          ? `Catatan: AI mendeteksi bukti ini mirip Dana Masuk. Form & lampiran tetap diisi otomatis (${data.modelUsed}).`
          : `Auto-fill berhasil (${data.modelUsed})${detailsCount > 0 ? ` • ${detailsCount} item barang terbaca` : ""}${uploadResult.status === "fulfilled" ? " • file bukti otomatis terlampir" : ""}.`;
      setScanSummary(summary);

      if (data.detectedType === "CASH_IN") {
        toast.info("Bukti terdeteksi mirip Dana Masuk, namun detail form tetap diisi otomatis.");
      } else {
        toast.success("Struk berhasil dipindai & diisi otomatis oleh Gemini AI.");
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memindai struk dengan Gemini AI.";
      setScanError(message);
      toast.error(message);
    } finally {
      setScanning(false);
    }
  };

  const handleUploadFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const prepared = await compressReceiptImage(file);
      const res = await financeApi.uploadReceipt(prepared.file);
      setReceipt((prev) => ({ ...prev, fileUrl: res.fileUrl }));
      setShowReceipt(true);
      if (prepared.compressed) {
        toast.info(
          `Foto struk dikompresi otomatis (${formatFileSize(prepared.originalSize)} → ${formatFileSize(prepared.finalSize)})`
        );
      } else {
        toast.success("File bukti berhasil diunggah.");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal mengunggah bukti.";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!description.trim()) {
      setError("Keterangan pengeluaran wajib diisi.");
      return;
    }
    if (numAmount <= 0) {
      setError("Nominal utama harus lebih dari Rp 0.");
      return;
    }

    const cleanedItems = receipt.items
      .filter((it) => it.name.trim())
      .map((it) => ({
        name: it.name.trim(),
        qty: Math.max(1, Number(it.qty) || 1),
        unitPrice: Math.max(0, Math.round(Number(it.unitPrice) || 0)),
      }));

    const hasReceiptInfo =
      showReceipt &&
      (Boolean(receipt.merchantName.trim()) ||
        Boolean(receipt.referenceNo.trim()) ||
        Boolean(receipt.fileUrl) ||
        cleanedItems.length > 0);

    setSubmitting(true);
    try {
      await financeApi.saveCashOut(
        {
          transactionDate,
          description: description.trim(),
          category: category.trim() || "Lain-lain",
          amount: numAmount,
          adminFee: numAdminFee,
          includeAdminInTotal,
          notes: notes.trim() || null,
          subWalletId: subWalletId || null,
          subWalletSyncMode: editingItem ? "none" : subWalletSyncMode,
          receipt: hasReceiptInfo
            ? {
                transactionType: receipt.transactionType,
                merchantName: receipt.merchantName.trim() || description.trim(),
                merchantLocation: receipt.merchantLocation.trim() || null,
                sourceAccount: receipt.sourceAccount.trim() || "Rekening Bank",
                referenceNo: receipt.referenceNo.trim() || null,
                qrisRefNo: receipt.qrisRefNo.trim() || null,
                items: cleanedItems,
                fileUrl: receipt.fileUrl,
              }
            : editingItem && !showReceipt
              ? null
              : undefined,
        },
        editingItem?.id
      );
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pengeluaran.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {editingItem ? "Edit Pengeluaran" : "Catat Pengeluaran"}
              </h2>
              <p className="text-xs text-slate-500">
                Input rincian biaya, potongan admin VA/Bank, dan lampiran struk audit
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

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <ReceiptScannerBanner
            accent="indigo"
            subtitle="Unggah atau tarik foto struk belanja, QRIS, VA, atau PDF — AI otomatis mengisi seluruh kolom & melampirkan bukti."
            scanning={scanning}
            scanSummary={scanSummary}
            scanError={scanError}
            onSelectFile={(file) => void handleScanReceiptFile(file)}
          />

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Tanggal Transaksi
                </label>
                <input
                  type="date"
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Kategori
                </label>
                <input
                  list="expense-categories"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
                <datalist id="expense-categories">
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Keterangan Pengeluaran
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Misal: Belanja Perlengkapan Toko / Top-up OVO Belanja"
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Nominal Utama (Rp)
                </label>
                <input
                  type="number"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Biaya Admin VA / Bank (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={adminFee}
                  onChange={(e) => setAdminFee(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={includeAdminInTotal}
                  onChange={(e) => setIncludeAdminInTotal(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Gabungkan Biaya Admin ke Total Pengeluaran</span>
              </label>
              <div className="text-right">
                <div className="text-[11px] font-medium text-slate-500">Total Masuk Laporan</div>
                <div className="text-base font-bold tabular-nums text-indigo-700">
                  {formatRupiah(computedTotal)}
                </div>
              </div>
            </div>

            {subWallets.length > 0 && (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-amber-950">
                    Tautkan ke Sub-Wallet (Opsional)
                  </label>
                  <select
                    value={subWalletId}
                    onChange={(e) => setSubWalletId(e.target.value)}
                    className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                  >
                    <option value="">-- Tidak ditautkan --</option>
                    {subWallets.map((sw) => (
                      <option key={sw.id} value={sw.id}>
                        {sw.name} (Sisa: {formatRupiah(sw.remainingBalance)})
                      </option>
                    ))}
                  </select>
                </div>
                {!editingItem && subWalletId && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-amber-950">
                      Sinkronisasi Otomatis Sub-Wallet
                    </label>
                    <select
                      value={subWalletSyncMode}
                      onChange={(e) =>
                        setSubWalletSyncMode(e.target.value as "none" | "allocate" | "use")
                      }
                      className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                    >
                      <option value="none">Hanya Tautkan (Referensi)</option>
                      <option value="allocate">+ Tambah Alokasi / Top-up E-Wallet</option>
                      <option value="use">+ Tambah Pemakaian Riil Sub-Wallet</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan singkat transaksi..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <ReceiptDetailsSection
            expanded={showReceipt}
            onToggle={() => setShowReceipt((v) => !v)}
            value={receipt}
            onChange={setReceipt}
            uploading={uploading}
            onUploadFile={(file) => void handleUploadFile(file)}
            onApplyItemsTotal={(total) => setAmount(String(total))}
          />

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
              disabled={submitting || uploading || scanning}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting
                ? "Menyimpan..."
                : editingItem
                  ? "Simpan Perubahan"
                  : "Simpan Pengeluaran"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
