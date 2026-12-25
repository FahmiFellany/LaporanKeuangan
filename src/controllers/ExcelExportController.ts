import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { BaseController } from "@/controllers/BaseController";
import { formatDateId, parseReceiptItems } from "@/lib/format";
import { reportModel, ReportModel } from "@/models/ReportModel";
import type { ReportResponseDTO } from "@/models/types";

export class ExcelExportController extends BaseController {
  constructor(private readonly model: ReportModel = reportModel) {
    super();
  }

  private buildMainSheet(report: ReportResponseDTO): XLSX.WorkSheet {
    const rows: Array<Array<string | number>> = [
      ["LAPORAN KEUANGAN & REKAPITULASI SALDO"],
      ["Periode", report.periodLabel],
      [],
      ["1. RINGKASAN DANA MASUK"],
      ["No", "Tanggal", "Keterangan Pemasukan", "Sumber Dana", "Nominal (Rp)", "Catatan"],
    ];

    if (report.cashIns.length === 0) {
      rows.push(["-", "-", "Belum ada data dana masuk", "-", 0, "-"]);
    } else {
      report.cashIns.forEach((ci, idx) => {
        rows.push([
          idx + 1,
          ci.isInitialBalance || !ci.date ? "-" : formatDateId(ci.date, true),
          ci.description,
          ci.sourceAccount,
          ci.amount,
          ci.notes ?? "",
        ]);
      });
    }
    rows.push(["", "", "TOTAL DANA TERSEDIA", "", report.summary.totalCashIn, ""]);
    rows.push([]);

    rows.push(["2. RINCIAN PENGELUARAN"]);
    rows.push([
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
      rows.push(["-", "-", "Belum ada data pengeluaran", "-", 0, 0, 0, "-", "-"]);
    } else {
      report.cashOuts.forEach((co, idx) => {
        const bukti = co.receipt?.receiptNumber
          ? `Bukti ${co.receipt.receiptNumber} dari ${totalReceipts}`
          : "-";
        rows.push([
          idx + 1,
          formatDateId(co.transactionDate, true),
          co.description,
          co.category,
          co.amount,
          co.adminFee,
          co.totalAmount,
          bukti,
          co.notes ?? "",
        ]);
      });
    }
    rows.push([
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
    rows.push([]);

    rows.push(["3. REKAPITULASI SALDO AKHIR"]);
    rows.push(["Komponen", "Keterangan", "Nominal (Rp)"]);
    rows.push(["Total Dana Tersedia", "Akumulasi dana masuk & saldo awal", report.summary.totalCashIn]);
    rows.push(["Total Pengeluaran", "Total pengeluaran periode laporan", report.summary.totalCashOut]);
    rows.push([
      "Saldo Sisa dari Belanja",
      "Total sisa Sub-Wallet / E-Wallet & Panjar",
      report.summary.totalSubWalletRemaining,
    ]);
    rows.push([
      "SISA SALDO AKHIR (TUNAI / REKENING)",
      "Dana Tersedia - Pengeluaran + Saldo Sisa dari Belanja",
      report.summary.finalBalance,
    ]);

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [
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
    return ws;
  }

  private buildSubWalletSheet(report: ReportResponseDTO): XLSX.WorkSheet {
    const rows: Array<Array<string | number>> = [
      ["REKONSILIASI SUB-WALLET, E-WALLET & SISA BELANJA"],
      [],
      [
        "No",
        "Nama Alokasi",
        "Dialokasikan (Rp)",
        "Terpakai Riil (Rp)",
        "Admin (Rp)",
        "Refund (Rp)",
        "Saldo Sisa (Rp)",
        "Status",
        "Catatan",
      ],
    ];

    if (report.subWallets.length === 0) {
      rows.push(["-", "Belum ada data Sub-Wallet", 0, 0, 0, 0, 0, "-", "-"]);
    } else {
      report.subWallets.forEach((sw, idx) => {
        rows.push([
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

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [
      { wch: 6 },
      { wch: 26 },
      { wch: 18 },
      { wch: 18 },
      { wch: 14 },
      { wch: 16 },
      { wch: 18 },
      { wch: 12 },
      { wch: 30 },
    ];
    return ws;
  }

  private buildReceiptsSheet(report: ReportResponseDTO): XLSX.WorkSheet {
    const rows: Array<Array<string | number>> = [
      ["AUDIT BUKTI TRANSAKSI"],
      ["Periode", report.periodLabel],
      [],
      [
        "No. Bukti",
        "Tanggal",
        "Jenis Transaksi",
        "Merchant",
        "Sumber Dana",
        "No. Referensi",
        "Total (Rp)",
        "Rincian Item",
      ],
    ];

    const withReceipts = report.cashOuts.filter((c) => c.receipt);
    if (withReceipts.length === 0) {
      rows.push(["-", "-", "Belum ada bukti transaksi", "-", "-", "-", 0, "-"]);
    } else {
      withReceipts.forEach((co) => {
        const r = co.receipt!;
        const items = parseReceiptItems(r.itemsJson)
          .map((it) => `${it.name} (${it.qty}x Rp ${it.unitPrice.toLocaleString("id-ID")})`)
          .join("; ");
        rows.push([
          `Bukti ${r.receiptNumber} dari ${withReceipts.length}`,
          formatDateId(co.transactionDate, true),
          r.transactionType,
          r.merchantName,
          r.sourceAccount,
          r.referenceNo ?? "",
          co.totalAmount,
          items,
        ]);
      });
    }

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [
      { wch: 18 },
      { wch: 14 },
      { wch: 22 },
      { wch: 26 },
      { wch: 18 },
      { wch: 22 },
      { wch: 16 },
      { wch: 40 },
    ];
    return ws;
  }

  async download(request: NextRequest) {
    try {
      const { searchParams } = new URL(request.url);
      const startDate = searchParams.get("startDate");
      const endDate = searchParams.get("endDate");
      const report = await this.model.generate(startDate, endDate);

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, this.buildMainSheet(report), "Laporan Keuangan");
      XLSX.utils.book_append_sheet(wb, this.buildSubWalletSheet(report), "Sub-Wallet");
      XLSX.utils.book_append_sheet(wb, this.buildReceiptsSheet(report), "Audit Bukti");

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
      return this.handleError(error, "Gagal mengekspor Excel");
    }
  }
}

export const excelExportController = new ExcelExportController();
