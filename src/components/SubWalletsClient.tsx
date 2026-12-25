"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Pencil,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { SubWalletDTO, formatRupiah } from "@/lib/format";

interface SubWalletsClientProps {
  initialItems: SubWalletDTO[];
}

type QuickActionMode = "allocate" | "use" | "refund";

export function SubWalletsClient({ initialItems }: SubWalletsClientProps) {
  const [items, setItems] = useState<SubWalletDTO[]>(initialItems);
  const [loading, setLoading] = useState(false);

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SubWalletDTO | null>(null);
  const [name, setName] = useState("");
  const [allocatedAmount, setAllocatedAmount] = useState("0");
  const [usedAmount, setUsedAmount] = useState("0");
  const [adminFeeAmount, setAdminFeeAmount] = useState("0");
  const [refundedAmount, setRefundedAmount] = useState("0");
  const [status, setStatus] = useState<"Aktif" | "Selesai">("Aktif");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Quick incremental action modal
  const [quickTarget, setQuickTarget] = useState<SubWalletDTO | null>(null);
  const [quickMode, setQuickMode] = useState<QuickActionMode>("allocate");
  const [quickAmount, setQuickAmount] = useState("");
  const [quickAdminFee, setQuickAdminFee] = useState("0");
  const [quickNote, setQuickNote] = useState("");
  const [autoCloseIfZero, setAutoCloseIfZero] = useState(true);
  const [quickSubmitting, setQuickSubmitting] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sub-wallets", { cache: "no-store" });
      if (res.ok) {
        const json: SubWalletDTO[] = await res.json();
        setItems(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const totals = useMemo(() => {
    return items.reduce(
      (acc, sw) => ({
        allocated: acc.allocated + sw.allocatedAmount,
        used: acc.used + sw.usedAmount,
        admin: acc.admin + sw.adminFeeAmount,
        refunded: acc.refunded + sw.refundedAmount,
        remaining: acc.remaining + sw.remainingBalance,
      }),
      { allocated: 0, used: 0, admin: 0, refunded: 0, remaining: 0 }
    );
  }, [items]);

  const openCreateModal = () => {
    setEditing(null);
    setName("");
    setAllocatedAmount("0");
    setUsedAmount("0");
    setAdminFeeAmount("0");
    setRefundedAmount("0");
    setStatus("Aktif");
    setNotes("");
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (sw: SubWalletDTO) => {
    setEditing(sw);
    setName(sw.name);
    setAllocatedAmount(String(sw.allocatedAmount));
    setUsedAmount(String(sw.usedAmount));
    setAdminFeeAmount(String(sw.adminFeeAmount));
    setRefundedAmount(String(sw.refundedAmount));
    setStatus(sw.status === "Selesai" ? "Selesai" : "Aktif");
    setNotes(sw.notes ?? "");
    setFormError(null);
    setFormOpen(true);
  };

  const openQuickModal = (sw: SubWalletDTO, mode: QuickActionMode) => {
    setQuickTarget(sw);
    setQuickMode(mode);
    setQuickAmount(mode === "refund" && sw.remainingBalance > 0 ? String(sw.remainingBalance) : "");
    setQuickAdminFee("0");
    setQuickNote("");
    setAutoCloseIfZero(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError("Nama Sub-Wallet / Alokasi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const url = editing ? `/api/sub-wallets/${editing.id}` : "/api/sub-wallets";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          allocatedAmount: Number(allocatedAmount) || 0,
          usedAmount: Number(usedAmount) || 0,
          adminFeeAmount: Number(adminFeeAmount) || 0,
          refundedAmount: Number(refundedAmount) || 0,
          status,
          notes: notes.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Gagal menyimpan Sub-Wallet");
        return;
      }
      setFormOpen(false);
      void reload();
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTarget) return;
    const amt = Math.max(0, Math.round(Number(quickAmount) || 0));
    const fee = Math.max(0, Math.round(Number(quickAdminFee) || 0));
    if (amt <= 0 && fee <= 0) return;

    setQuickSubmitting(true);
    try {
      const labelMap: Record<QuickActionMode, string> = {
        allocate: `Top-up/Alokasi +${formatRupiah(amt)}`,
        use: `Pemakaian Riil ${formatRupiah(amt)}${fee > 0 ? ` (+Admin ${formatRupiah(fee)})` : ""}`,
        refund: `Refund ke Rekening ${formatRupiah(amt)}`,
      };
      const appendNote = quickNote.trim()
        ? `[${labelMap[quickMode]}] ${quickNote.trim()}`
        : "";

      const res = await fetch(`/api/sub-wallets/${quickTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: quickMode,
          amount: amt,
          adminFee: fee,
          appendNote,
          autoCloseIfZero: quickMode === "refund" ? autoCloseIfZero : false,
        }),
      });
      if (res.ok) {
        setQuickTarget(null);
        void reload();
      }
    } finally {
      setQuickSubmitting(false);
    }
  };

  const handleDelete = async (sw: SubWalletDTO) => {
    const confirmed = window.confirm(
      `Hapus Sub-Wallet "${sw.name}"? Saldo Sisa dari Belanja di Dashboard akan langsung menyesuaikan.`
    );
    if (!confirmed) return;
    const res = await fetch(`/api/sub-wallets/${sw.id}`, { method: "DELETE" });
    if (res.ok) {
      void reload();
    }
  };

  const liveFormRemaining =
    (Number(allocatedAmount) || 0) -
    (Number(usedAmount) || 0) -
    (Number(adminFeeAmount) || 0) -
    (Number(refundedAmount) || 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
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
            Catat alokasi dana tunai / top-up bertahap ke OVO & ShopeePay, pemakaian riil, potongan admin, dan refund ke rekening utama. Total <strong>Saldo Sisa</strong> otomatis masuk ke kartu <em>Saldo Sisa dari Belanja</em> di Dashboard.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Sub-Wallet / Alokasi
        </button>
      </div>

      {/* Aggregate Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Dialokasikan
          </div>
          <div className="mt-2 text-lg font-extrabold tabular-nums text-slate-900">
            {formatRupiah(totals.allocated)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Terpakai Riil
          </div>
          <div className="mt-2 text-lg font-extrabold tabular-nums text-indigo-700">
            {formatRupiah(totals.used)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Admin E-Wallet
          </div>
          <div className="mt-2 text-lg font-extrabold tabular-nums text-rose-700">
            {formatRupiah(totals.admin)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Refund ke Rekening
          </div>
          <div className="mt-2 text-lg font-extrabold tabular-nums text-emerald-700">
            {formatRupiah(totals.refunded)}
          </div>
        </div>
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
            Saldo Sisa dari Belanja
          </div>
          <div className="mt-2 text-lg font-extrabold tabular-nums text-amber-900">
            {formatRupiah(totals.remaining)}
          </div>
        </div>
      </div>

      {/* Sub-Wallets List */}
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
              Tambahkan kantong alokasi seperti <strong>Alokasi Tunai</strong>, <strong>OVO</strong>, atau <strong>ShopeePay</strong> untuk melacak dana panjar belanja, potongan admin, refund, dan sisa mengendap secara akurat.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" /> Buat Sub-Wallet Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {items.map((sw) => {
              const totalConsumed = sw.usedAmount + sw.adminFeeAmount + sw.refundedAmount;
              const pct =
                sw.allocatedAmount > 0
                  ? Math.min(100, Math.round((totalConsumed / sw.allocatedAmount) * 100))
                  : 0;

              return (
                <div
                  key={sw.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-extrabold text-slate-900">
                            {sw.name}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              sw.status === "Selesai"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {sw.status === "Selesai" && (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            {sw.status}
                          </span>
                        </div>
                        {sw._count && sw._count.cashOuts > 0 && (
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            Tertaut ke {sw._count.cashOuts} transaksi pengeluaran
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(sw)}
                          title="Edit manual"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(sw)}
                          title="Hapus"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-4">
                      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                        <span>Realisasi & Refund ({pct}%)</span>
                        <span className="tabular-nums text-amber-800">
                          Sisa: {formatRupiah(sw.remainingBalance)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${
                            sw.remainingBalance === 0 ? "bg-emerald-500" : "bg-indigo-600"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Metrics Grid */}
                    <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-4">
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                          Dialokasikan
                        </div>
                        <div className="mt-0.5 font-bold tabular-nums text-slate-900">
                          {formatRupiah(sw.allocatedAmount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                          Terpakai Riil
                        </div>
                        <div className="mt-0.5 font-bold tabular-nums text-indigo-700">
                          {formatRupiah(sw.usedAmount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                          Admin E-Wallet
                        </div>
                        <div className="mt-0.5 font-bold tabular-nums text-rose-700">
                          {formatRupiah(sw.adminFeeAmount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-slate-500">
                          Refund
                        </div>
                        <div className="mt-0.5 font-bold tabular-nums text-emerald-700">
                          {formatRupiah(sw.refundedAmount)}
                        </div>
                      </div>
                    </div>

                    {sw.notes && (
                      <div className="mt-3 whitespace-pre-line rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        {sw.notes}
                      </div>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => openQuickModal(sw, "allocate")}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Coins className="h-3.5 w-3.5 text-indigo-600" />+ Top-up / Alokasi
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuickModal(sw, "use")}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 text-amber-600" />+ Pemakaian Riil
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuickModal(sw, "refund")}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />+ Refund ke Rekening
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit SubWallet Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? "Edit Sub-Wallet" : "Tambah Sub-Wallet / Alokasi Dana"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-4 px-6 py-5">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                  {formError}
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
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "Aktif" | "Selesai")}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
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
                  {formatRupiah(liveFormRemaining)}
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
                  onClick={() => setFormOpen(false)}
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
      )}

      {/* Quick Action Modal (Top-up / Pemakaian / Refund) */}
      {quickTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                  <ArrowUpRight className="h-4 w-4 text-indigo-600" />
                  {quickMode === "allocate" && "Tambah Top-up / Alokasi"}
                  {quickMode === "use" && "Catat Pemakaian Riil"}
                  {quickMode === "refund" && "Catat Refund ke Rekening Utama"}
                </h2>
                <p className="text-xs text-slate-500">
                  {quickTarget.name} • Sisa saat ini:{" "}
                  <strong>{formatRupiah(quickTarget.remainingBalance)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleQuickSubmit} className="space-y-4 px-6 py-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {quickMode === "allocate" && "Nominal Top-up / Alokasi Baru (Rp)"}
                  {quickMode === "use" && "Nominal Pemakaian Riil (Rp)"}
                  {quickMode === "refund" && "Nominal Dikembalikan ke Rekening Utama (Rp)"}
                </label>
                <input
                  type="number"
                  min={1}
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold tabular-nums text-slate-900"
                />
              </div>

              {quickMode === "use" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Potongan Admin E-Wallet (Rp, opsional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={quickAdminFee}
                    onChange={(e) => setQuickAdminFee(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900"
                  />
                </div>
              )}

              {quickMode === "refund" && (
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
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder="Misal: Top-up tahap 2 via Bank Mandiri"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setQuickTarget(null)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={quickSubmitting}
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {quickSubmitting ? "Menyimpan..." : "Simpan Mutasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
