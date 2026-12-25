"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileSpreadsheet, LayoutDashboard, Lock, Printer, Wallet } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard & Laporan", shortLabel: "Dashboard", icon: LayoutDashboard },
  { href: "/sub-wallets", label: "Sub-Wallet & Rekonsiliasi", shortLabel: "Sub-Wallet", icon: Wallet },
  { href: "/print", label: "Buku Bukti (PDF)", shortLabel: "PDF", icon: Printer },
];

interface NavbarProps {
  authEnabled?: boolean;
}

export function Navbar({ authEnabled = false }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/login") {
    return null;
  }

  const handleLock = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-3 py-2.5 sm:px-6 sm:py-3 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm sm:h-9 sm:w-9">
              <FileSpreadsheet className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-slate-900">
                ERP Laporan Keuangan
              </div>
              <div className="truncate text-[11px] font-medium text-slate-500">
                Single-User • Pencatatan Kas & Audit Bukti
              </div>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 md:hidden">
            <span
              title="PostgreSQL Cloud Active"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Cloud
            </span>
            {authEnabled && (
              <button
                type="button"
                onClick={() => void handleLock()}
                title="Kunci Akses Dashboard"
                aria-label="Kunci Akses Dashboard"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Lock className="h-3.5 w-3.5 text-slate-500" />
                <span>Kunci</span>
              </button>
            )}
          </div>
        </div>

        <nav className="grid w-full grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 md:flex md:w-auto md:items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors sm:px-3 md:text-sm ${
                  isActive
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="truncate sm:hidden">{item.shortLabel}</span>
                <span className="hidden truncate sm:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            PostgreSQL Cloud
          </div>
          {authEnabled && (
            <button
              type="button"
              onClick={() => void handleLock()}
              title="Kunci Akses Dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              <span>Kunci</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
