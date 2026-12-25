import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { isAuthEnabled } from "@/lib/auth";
import { Navbar } from "@/views/layout/Navbar";
import { ToastProvider } from "@/views/common/ToastProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ERP Laporan Keuangan — Single-User Cashflow & Audit",
  description:
    "Aplikasi web ERP Keuangan Single-User berbasis OOP MVC untuk pencatatan dana masuk, pengeluaran, audit bukti struk, rekonsiliasi Sub-Wallet, dan ekspor CSV/Excel/PDF.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const authEnabled = isAuthEnabled();

  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <ToastProvider>
          <Navbar authEnabled={authEnabled} />
          <main className="flex-1">{children}</main>
        </ToastProvider>
      </body>
    </html>
  );
}
