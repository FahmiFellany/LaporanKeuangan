"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileSpreadsheet, LayoutDashboard, Lock, Printer, Wallet } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard & Laporan", icon: LayoutDashboard },
  { href: "/sub-wallets", label: "Sub-Wallet & Rekonsiliasi", icon: Wallet },
  { href: "/print", label: "Buku Bukti (PDF)", icon: Printer },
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
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-slate-900">
              ERP Laporan Keuangan
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              Single-User • Pencatatan Kas & Audit Bukti
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  isActive
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 md:inline-flex">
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
