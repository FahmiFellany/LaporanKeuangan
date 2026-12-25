"use client";

import { useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Plus,
  Receipt,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  CashOutDTO,
  EXPENSE_CATEGORIES,
  SOURCE_ACCOUNTS,
  SubWalletDTO,
  TRANSACTION_TYPES,
  formatDateInputValue,
  formatRupiah,
  getDisplayFileUrl,
  isPdfUrl,
  parseReceiptItems,
} from "@/lib/format";

interface DraftItem {
  name: string;
  qty: string;
  unitPrice: string;
}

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
  const [adminFee, setAdminFee] = useState(
    editingItem ? String(editingItem.adminFee) : "0"
  );
  const [includeAdminInTotal, setIncludeAdminInTotal] = useState(
    editingItem?.includeAdminInTotal ?? true
  );
  const [notes, setNotes] = useState(editingItem?.notes ?? "");
  const [subWalletId, setSubWalletId] = useState(editingItem?.subWalletId ?? "");
  const [subWalletSyncMode, setSubWalletSyncMode] = useState<
    "none" | "allocate" | "use"
  >("none");

  // Receipt optional section
  const [showReceiptSection, setShowReceiptSection] = useState(
    Boolean(editingItem?.receipt)
  );
  const [transactionType, setTransactionType] = useState<string>(
    editingItem?.receipt?.transactionType ?? TRANSACTION_TYPES[0]
  );
  const [merchantName, setMerchantName] = useState(
    editingItem?.receipt?.merchantName ?? ""
  );
  const [merchantLocation, setMerchantLocation] = useState(
    editingItem?.receipt?.merchantLocation ?? ""
  );
  const [sourceAccount, setSourceAccount] = useState(
    editingItem?.receipt?.sourceAccount ?? "Bank Mandiri"
  );
  const [referenceNo, setReferenceNo] = useState(
    editingItem?.receipt?.referenceNo ?? ""
  );
  const [qrisRefNo, setQrisRefNo] = useState(editingItem?.receipt?.qrisRefNo ?? "");
  const [items, setItems] = useState<DraftItem[]>(() => {
    const parsed = parseReceiptItems(editingItem?.receipt?.itemsJson);
    return parsed.map((p) => ({
      name: p.name,
      qty: String(p.qty),
      unitPrice: String(p.unitPrice),
    }));
  });
  const [fileUrl, setFileUrl] = useState<string | null>(
    editingItem?.receipt?.fileUrl ?? null
  );
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const numAmount = Math.max(0, Number(amount.replace(/[^\d]/g, "")) || 0);
  const numAdminFee = Math.max(0, Number(adminFee.replace(/[^\d]/g, "")) || 0);
  const computedTotal = includeAdminInTotal ? numAmount + numAdminFee : numAmount;

  const itemsTotal = items.reduce((sum, item) => {
    const q = Math.max(1, Number(item.qty) || 1);
    const p = Math.max(0, Number(item.unitPrice) || 0);
    return sum + q * p;
  }, 0);

  const handleUploadFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengunggah bukti.");
        return;
      }
      setFileUrl(json.fileUrl);
      setShowReceiptSection(true);
    } catch {
      setError("Terjadi kesalahan saat mengunggah file.");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleUploadFile(file);
    }
  };

  const addItemRow = () => {
    setItems((prev) => [...prev, { name: "", qty: "1", unitPrice: "" }]);
  };

  const updateItemRow = (index: number, field: keyof DraftItem, value: string) => {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const removeItemRow = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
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

    const cleanedItems = items
      .filter((it) => it.name.trim())
      .map((it) => ({
        name: it.name.trim(),
        qty: Math.max(1, Number(it.qty) || 1),
        unitPrice: Math.max(0, Math.round(Number(it.unitPrice) || 0)),
      }));

    const hasReceiptInfo =
      showReceiptSection &&
      (Boolean(merchantName.trim()) ||
        Boolean(referenceNo.trim()) ||
        Boolean(fileUrl) ||
        cleanedItems.length > 0);

    setSubmitting(true);
    try {
      const url = editingItem ? `/api/cash-out/${editingItem.id}` : "/api/cash-out";
      const method = editingItem ? "PATCH" : "POST";

      const payload = {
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
              transactionType,
              merchantName: merchantName.trim() || description.trim(),
              merchantLocation: merchantLocation.trim() || null,
              sourceAccount: sourceAccount.trim() || "Rekening Bank",
              referenceNo: referenceNo.trim() || null,
              qrisRefNo: qrisRefNo.trim() || null,
              items: cleanedItems,
              fileUrl,
            }
          : editingItem && !showReceiptSection
            ? null
            : undefined,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan pengeluaran");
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

  const displayPreviewUrl = getDisplayFileUrl(fileUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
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

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* Main Section */}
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                  placeholder="Pilih atau ketik kategori"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                  step={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Biaya Admin VA / Bank (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={adminFee}
                  onChange={(e) => setAdminFee(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={includeAdminInTotal}
                  onChange={(e) => setIncludeAdminInTotal(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Gabungkan Biaya Admin ke Total Pengeluaran</span>
              </label>
              <div className="text-right">
                <div className="text-[11px] font-medium text-slate-500">
                  Total Masuk Laporan
                </div>
                <div className="text-base font-bold tabular-nums text-indigo-700">
                  {formatRupiah(computedTotal)}
                </div>
              </div>
            </div>

            {/* Optional Sub-Wallet Link */}
            {subWallets.length > 0 && (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-amber-950">
                    Tautkan ke Sub-Wallet (Opsional)
                  </label>
                  <select
                    value={subWalletId}
                    onChange={(e) => setSubWalletId(e.target.value)}
                    className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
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
                      className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Collapsible Optional Section: Detail Struk & Upload Bukti */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setShowReceiptSection((v) => !v)}
              className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-left transition-colors hover:bg-slate-100"
            >
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Detail Struk & Upload Bukti (Opsional)
                </div>
                <div className="text-xs text-slate-500">
                  Jenis transaksi, merchant, no. referensi, rincian item, dan lampiran gambar/PDF
                </div>
              </div>
              {showReceiptSection ? (
                <ChevronUp className="h-5 w-5 text-slate-500" />
              ) : (
                <ChevronDown className="h-5 w-5 text-slate-500" />
              )}
            </button>

            {showReceiptSection && (
              <div className="space-y-4 border-t border-slate-200 bg-white p-4">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Jenis Transaksi
                    </label>
                    <select
                      value={transactionType}
                      onChange={(e) => setTransactionType(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      {TRANSACTION_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Sumber Dana
                    </label>
                    <input
                      list="receipt-source-accounts"
                      value={sourceAccount}
                      onChange={(e) => setSourceAccount(e.target.value)}
                      placeholder="Bank Mandiri / ShopeePay / OVO"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                    <datalist id="receipt-source-accounts">
                      {SOURCE_ACCOUNTS.map((acc) => (
                        <option key={acc} value={acc} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Penerima / Merchant / Penyedia Jasa
                    </label>
                    <input
                      type="text"
                      value={merchantName}
                      onChange={(e) => setMerchantName(e.target.value)}
                      placeholder="Misal: Indomaret / Tokopedia / PLN"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Kota / Lokasi (Opsional)
                    </label>
                    <input
                      type="text"
                      value={merchantLocation}
                      onChange={(e) => setMerchantLocation(e.target.value)}
                      placeholder="Misal: Jakarta Selatan / Bandung"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      No. Referensi / Nota / SN / RRN
                    </label>
                    <input
                      type="text"
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      placeholder="Misal: 2026121900123456"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      No. Ref QRIS (Opsional)
                    </label>
                    <input
                      type="text"
                      value={qrisRefNo}
                      onChange={(e) => setQrisRefNo(e.target.value)}
                      placeholder="Opsional untuk QR Bayar"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Drag-and-Drop File Upload */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Upload Foto Struk / PDF Bukti (disimpan ke /public/uploads)
                  </label>

                  {!fileUrl ? (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                        dragOver
                          ? "border-indigo-500 bg-indigo-50"
                          : "border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-slate-50"
                      }`}
                    >
                      <UploadCloud className="mb-2 h-7 w-7 text-indigo-500" />
                      <div className="text-xs font-semibold text-slate-700">
                        {uploading
                          ? "Mengunggah file bukti..."
                          : "Tarik & lepas file di sini, atau klik untuk memilih"}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        Mendukung PNG, JPG, WEBP, atau PDF (Maks. 10 MB)
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleUploadFile(file);
                          e.target.value = "";
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                      <div className="flex items-center gap-3 overflow-hidden">
                        {isPdfUrl(fileUrl) ? (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                            <FileText className="h-6 w-6" />
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={displayPreviewUrl || ""}
                            alt="Preview struk"
                            className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-emerald-900">
                            File bukti terunggah
                          </div>
                          <div className="truncate font-mono text-[11px] text-emerald-700">
                            {fileUrl}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFileUrl(null)}
                        className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>

                {/* Dynamic Rincian Item Barang */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Rincian Item Barang (Nota Toko / Marketplace)
                    </label>
                    <button
                      type="button"
                      onClick={addItemRow}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      <Plus className="h-3.5 w-3.5" /> Tambah Item
                    </button>
                  </div>

                  {items.length > 0 && (
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                      {items.map((item, idx) => (
                        <div key={idx} className="grid grid-cols-12 items-center gap-2">
                          <input
                            type="text"
                            placeholder="Nama barang"
                            value={item.name}
                            onChange={(e) => updateItemRow(idx, "name", e.target.value)}
                            className="col-span-5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                          />
                          <input
                            type="number"
                            min={1}
                            placeholder="Qty"
                            value={item.qty}
                            onChange={(e) => updateItemRow(idx, "qty", e.target.value)}
                            className="col-span-2 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-center text-xs tabular-nums text-slate-900"
                          />
                          <input
                            type="number"
                            min={0}
                            placeholder="Harga satuan"
                            value={item.unitPrice}
                            onChange={(e) => updateItemRow(idx, "unitPrice", e.target.value)}
                            className="col-span-4 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => removeItemRow(idx)}
                            className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}

                      <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                        <span className="text-xs font-semibold text-slate-600 tabular-nums">
                          Total Item: {formatRupiah(itemsTotal)}
                        </span>
                        {itemsTotal > 0 && (
                          <button
                            type="button"
                            onClick={() => setAmount(String(itemsTotal))}
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            Pakai sebagai Nominal Utama
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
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
              disabled={submitting || uploading}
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
