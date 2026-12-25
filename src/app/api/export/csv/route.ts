import { NextRequest, NextResponse } from "next/server";
import { getReportData } from "@/lib/report";
import { formatDateId } from "@/lib/format";

export const dynamic = "force-dynamic";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsvRow(cells: Array<string | number | null | undefined>): string {
  return cells.map(escapeCsvCell).join(",");
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const report = await getReportData(startDate, endDate);

    const rows: string[] = [];

    rows.push(toCsvRow(["LAPORAN KEUANGAN & REKAPITULASI SALDO"]));
    rows.push(toCsvRow(["Periode", report.periodLabel]));
    rows.push(toCsvRow([]));

    // 1. Ringkasan Dana Masuk
    rows.push(toCsvRow(["1. RINGKASAN DANA MASUK"]));
    rows.push(toCsvRow(["No", "Tanggal", "Keterangan Pemasukan", "Sumber Dana", "Nominal (Rp)", "Catatan"]));
    if (report.cashIns.length === 0) {
      rows.push(toCsvRow(["-", "-", "Belum ada data dana masuk", "-", 0, "-"]));
    } else {
      report.cashIns.forEach((ci, idx) => {
        rows.push(
          toCsvRow([
            idx + 1,
            ci.isInitialBalance || !ci.date ? "-" : formatDateId(ci.date, true),
            ci.description,
            ci.sourceAccount,
            ci.amount,
            ci.notes ?? "",
          ])
        );
      });
    }
    rows.push(toCsvRow(["", "", "TOTAL DANA TERSEDIA", "", report.summary.totalCashIn, ""]));
    rows.push(toCsvRow([]));

    // 2. Rincian Pengeluaran
    rows.push(toCsvRow(["2. RINCIAN PENGELUARAN"]));
    rows.push(
      toCsvRow([
        "No",
        "Tanggal",
        "Keterangan Pengeluaran",
        "Kategori",
        "Nominal Utama (Rp)",
        "Biaya Admin (Rp)",
        "Total Pengeluaran (Rp)",
        "No. Bukti",
        "No. Referensi",
        "Catatan",
      ])
    );
    if (report.cashOuts.length === 0) {
      rows.push(toCsvRow(["-", "-", "Belum ada data pengeluaran", "-", 0, 0, 0, "-", "-", "-"]));
    } else {
      const totalReceipts = report.cashOuts.filter((c) => c.receipt).length;
      report.cashOuts.forEach((co, idx) => {
        const buktiLabel = co.receipt?.receiptNumber
          ? `Bukti ${co.receipt.receiptNumber} dari ${totalReceipts}`
          : "-";
        rows.push(
          toCsvRow([
            idx + 1,
            formatDateId(co.transactionDate, true),
            co.description,
            co.category,
            co.amount,
            co.adminFee,
            co.totalAmount,
            buktiLabel,
            co.receipt?.referenceNo ?? "",
            co.notes ?? "",
          ])
        );
      });
    }
    rows.push(
      toCsvRow([
        "",
        "",
        "TOTAL PENGELUARAN",
        "",
        report.cashOuts.reduce((s, c) => s + c.amount, 0),
        report.summary.totalAdminFee,
        report.summary.totalCashOut,
        "",
        "",
        "",
      ])
    );
    rows.push(toCsvRow([]));

    // 3. Rekapitulasi Saldo Akhir
    rows.push(toCsvRow(["3. REKAPITULASI SALDO AKHIR"]));
    rows.push(toCsvRow(["Uraian", "Rumus / Keterangan", "Nominal (Rp)"]));
    rows.push(toCsvRow(["Total Dana Tersedia", "SUM(Dana Masuk)", report.summary.totalCashIn]));
    rows.push(toCsvRow(["Total Pengeluaran", "SUM(Rincian Pengeluaran)", report.summary.totalCashOut]));
    rows.push(
      toCsvRow([
        "Saldo Sisa dari Belanja (Sub-Wallet / E-Wallet)",
        "SUM(Sisa Sub-Wallet)",
        report.summary.totalSubWalletRemaining,
      ])
    );
    rows.push(
      toCsvRow([
        "SISA SALDO AKHIR (TUNAI / REKENING)",
        "Dana Tersedia - Pengeluaran + Saldo Sisa dari Belanja",
        report.summary.finalBalance,
      ])
    );

    if (report.subWallets.length > 0) {
      rows.push(toCsvRow([]));
      rows.push(toCsvRow(["LAMPIRAN REKONSILIASI SUB-WALLET / E-WALLET"]));
      rows.push(
        toCsvRow([
          "Nama Alokasi",
          "Dana Dialokasikan (Rp)",
          "Terpakai Riil (Rp)",
          "Admin E-Wallet (Rp)",
          "Dikembalikan / Refund (Rp)",
          "Saldo Sisa (Rp)",
          "Status",
          "Catatan",
        ])
      );
      report.subWallets.forEach((sw) => {
        rows.push(
          toCsvRow([
            sw.name,
            sw.allocatedAmount,
            sw.usedAmount,
            sw.adminFeeAmount,
            sw.refundedAmount,
            sw.remainingBalance,
            sw.status,
            sw.notes ?? "",
          ])
        );
      });
    }

    const csvContent = "\uFEFF" + rows.join("\r\n");
    const safePeriod = (startDate || "semua") + (endDate ? `_sd_${endDate}` : "");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="Laporan_Keuangan_${safePeriod}.csv"`,
      },
    });
  } catch (error) {
    console.error("GET /api/export/csv error:", error);
    return NextResponse.json({ error: "Gagal mengekspor CSV" }, { status: 500 });
  }
}
