import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getReportData } from "@/lib/report";
import { formatDateId, parseReceiptItems } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const report = await getReportData(startDate, endDate);

    const wb = XLSX.utils.book_new();

    // Sheet 1: Laporan Keuangan Lengkap (3 Bagian)
    const sheet1Rows: Array<Array<string | number>> = [
      ["LAPORAN KEUANGAN & REKAPITULASI SALDO"],
      ["Periode", report.periodLabel],
      [],
      ["1. RINGKASAN DANA MASUK"],
      ["No", "Tanggal", "Keterangan Pemasukan", "Sumber Dana", "Nominal (Rp)", "Catatan"],
    ];

    if (report.cashIns.length === 0) {
      sheet1Rows.push(["-", "-", "Belum ada data dana masuk", "-", 0, "-"]);
    } else {
      report.cashIns.forEach((ci, idx) => {
        sheet1Rows.push([
          idx + 1,
          ci.isInitialBalance || !ci.date ? "-" : formatDateId(ci.date, true),
          ci.description,
          ci.sourceAccount,
          ci.amount,
          ci.notes ?? "",
        ]);
      });
    }
    sheet1Rows.push(["", "", "TOTAL DANA TERSEDIA", "", report.summary.totalCashIn, ""]);
    sheet1Rows.push([]);

    sheet1Rows.push(["2. RINCIAN PENGELUARAN"]);
    sheet1Rows.push([
      "No",
      "Tanggal",
      "Keterangan Pengeluaran",
      "Kategori",
      "Nominal Utama (Rp)",
      "Biaya Admin (Rp)",
      "Total (Rp)",
      "No. Bukti",
      "Catatan",
    ]);

    const totalReceipts = report.cashOuts.filter((c) => c.receipt).length;
    if (report.cashOuts.length === 0) {
      sheet1Rows.push(["-", "-", "Belum ada data pengeluaran", "-", 0, 0, 0, "-", "-"]);
    } else {
      report.cashOuts.forEach((co, idx) => {
        const buktiLabel = co.receipt?.receiptNumber
          ? `Bukti ${co.receipt.receiptNumber} dari ${totalReceipts}`
          : "-";
        sheet1Rows.push([
          idx + 1,
          formatDateId(co.transactionDate, true),
          co.description,
          co.category,
          co.amount,
          co.adminFee,
          co.totalAmount,
          buktiLabel,
          co.notes ?? "",
        ]);
      });
    }
    sheet1Rows.push([
      "",
      "",
      "TOTAL PENGELUARAN",
      "",
      report.cashOuts.reduce((s, c) => s + c.amount, 0),
      report.summary.totalAdminFee,
      report.summary.totalCashOut,
      "",
      "",
    ]);
    sheet1Rows.push([]);

    sheet1Rows.push(["3. REKAPITULASI SALDO AKHIR"]);
    sheet1Rows.push(["Komponen", "Keterangan", "Nominal (Rp)"]);
    sheet1Rows.push(["Total Dana Tersedia", "Jumlah seluruh dana masuk & saldo awal", report.summary.totalCashIn]);
    sheet1Rows.push(["Total Pengeluaran", "Jumlah seluruh pengeluaran periode laporan", report.summary.totalCashOut]);
    sheet1Rows.push([
      "Saldo Sisa dari Belanja",
      "Total sisa mengendap pada Sub-Wallet / E-Wallet & Panjar",
      report.summary.totalSubWalletRemaining,
    ]);
    sheet1Rows.push([
      "SISA SALDO AKHIR (TUNAI / REKENING)",
      "Dana Tersedia - Pengeluaran + Saldo Sisa dari Belanja",
      report.summary.finalBalance,
    ]);

    const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
    ws1["!cols"] = [
      { wch: 6 },
      { wch: 15 },
      { wch: 36 },
      { wch: 24 },
      { wch: 18 },
      { wch: 16 },
      { wch: 18 },
      { wch: 18 },
      { wch: 28 },
    ];
    XLSX.utils.book_append_sheet(wb, ws1, "Laporan Keuangan");

    // Sheet 2: Rekonsiliasi Sub-Wallet
    const sheet2Rows: Array<Array<string | number>> = [
      ["REKONSILIASI SUB-WALLET, E-WALLET & SISA BELANJA"],
      [],
      [
        "No",
        "Nama Alokasi / E-Wallet",
        "Dialokasikan (Rp)",
        "Terpakai Riil (Rp)",
        "Biaya Admin (Rp)",
        "Refund ke Rekening (Rp)",
        "Saldo Sisa (Rp)",
        "Status",
        "Catatan",
      ],
    ];
    if (report.subWallets.length === 0) {
      sheet2Rows.push(["-", "Belum ada data Sub-Wallet", 0, 0, 0, 0, 0, "-", "-"]);
    } else {
      report.subWallets.forEach((sw, idx) => {
        sheet2Rows.push([
          idx + 1,
          sw.name,
          sw.allocatedAmount,
          sw.usedAmount,
          sw.adminFeeAmount,
          sw.refundedAmount,
          sw.remainingBalance,
          sw.status,
          sw.notes ?? "",
        ]);
      });
    }
    sheet2Rows.push([
      "",
      "TOTAL SALDO SISA DARI BELANJA",
      report.subWallets.reduce((s, x) => s + x.allocatedAmount, 0),
      report.subWallets.reduce((s, x) => s + x.usedAmount, 0),
      report.subWallets.reduce((s, x) => s + x.adminFeeAmount, 0),
      report.subWallets.reduce((s, x) => s + x.refundedAmount, 0),
      report.summary.totalSubWalletRemaining,
      "",
      "",
    ]);

    const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
    ws2["!cols"] = [
      { wch: 6 },
      { wch: 28 },
      { wch: 18 },
      { wch: 18 },
      { wch: 16 },
      { wch: 20 },
      { wch: 18 },
      { wch: 12 },
      { wch: 30 },
    ];
    XLSX.utils.book_append_sheet(wb, ws2, "Sub-Wallet");

    // Sheet 3: Audit Bukti Transaksi
    const sheet3Rows: Array<Array<string | number>> = [
      ["AUDIT BUKTI TRANSAKSI"],
      ["Periode", report.periodLabel],
      [],
      [
        "No. Bukti",
        "Tanggal",
        "Jenis Transaksi",
        "Merchant / Penerima",
        "Lokasi",
        "Sumber Dana",
        "No. Referensi",
        "QRIS Ref",
        "Nominal (Rp)",
        "Admin (Rp)",
        "Total (Rp)",
        "Rincian Item",
      ],
    ];

    const withReceipts = report.cashOuts.filter((c) => c.receipt);
    if (withReceipts.length === 0) {
      sheet3Rows.push(["-", "-", "Belum ada bukti transaksi", "-", "-", "-", "-", "-", 0, 0, 0, "-"]);
    } else {
      withReceipts.forEach((co) => {
        const r = co.receipt!;
        const items = parseReceiptItems(r.itemsJson);
        const itemSummary = items
          .map((it) => `${it.name} (${it.qty} x Rp ${it.unitPrice.toLocaleString("id-ID")})`)
          .join("; ");
        sheet3Rows.push([
          `Bukti ${r.receiptNumber} dari ${withReceipts.length}`,
          formatDateId(co.transactionDate, true),
          r.transactionType,
          r.merchantName,
          r.merchantLocation ?? "",
          r.sourceAccount,
          r.referenceNo ?? "",
          r.qrisRefNo ?? "",
          co.amount,
          co.adminFee,
          co.totalAmount,
          itemSummary,
        ]);
      });
    }

    const ws3 = XLSX.utils.aoa_to_sheet(sheet3Rows);
    ws3["!cols"] = [
      { wch: 18 },
      { wch: 14 },
      { wch: 22 },
      { wch: 26 },
      { wch: 18 },
      { wch: 18 },
      { wch: 22 },
      { wch: 20 },
      { wch: 16 },
      { wch: 14 },
      { wch: 16 },
      { wch: 40 },
    ];
    XLSX.utils.book_append_sheet(wb, ws3, "Audit Bukti");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    const safePeriod = (startDate || "semua") + (endDate ? `_sd_${endDate}` : "");

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="Laporan_Keuangan_${safePeriod}.xlsx"`,
      },
    });
  } catch (error) {
    console.error("GET /api/export/excel error:", error);
    return NextResponse.json({ error: "Gagal mengekspor Excel" }, { status: 500 });
  }
}
