"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Lock, ShieldCheck } from "lucide-react";

interface LoginViewProps {
  nextPath: string;
}

export function LoginView({ nextPath }: LoginViewProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Gagal masuk");
        return;
      }
      const safeTarget = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      router.push(safeTarget);
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-lg">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-extrabold tracking-tight text-slate-900">
            ERP Laporan Keuangan
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Masukkan PIN / Password akses untuk membuka dashboard keuangan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="app-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              PIN / Password Akses
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="app-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan PIN / Password..."
                autoFocus
                required
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {loading ? "Memverifikasi..." : "Buka Dashboard"}
          </button>
        </form>
      </div>
    </div>
  );
}
