"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("[AppError]", error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-lg font-extrabold text-slate-900">
        Gagal Memuat Data Keuangan
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-slate-600">
        Terjadi gangguan koneksi ke database PostgreSQL (misalnya saat cold-start server). Silakan
        muat ulang untuk mencoba lagi.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
      >
        <RotateCcw className="h-4 w-4" />
        Coba Lagi
      </button>
    </div>
  );
}
