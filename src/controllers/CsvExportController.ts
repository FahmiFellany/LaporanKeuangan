import { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import { formatDateId } from "@/lib/format";
import { reportModel, ReportModel } from "@/models/ReportModel";
import type { ReportResponseDTO } from "@/models/types";

export class CsvExportController extends BaseController {
  constructor(private readonly model: ReportModel = reportModel) {
    super();
  }

  private escapeCell(value: string | number | null | undefined): string {
    const str = String(value ?? "");
    if (/[,"\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  private row(cells: Array<string | number | null | undefined>): string {
    return cells.map((c) => this.escapeCell(c)).join(",");
  }

  private buildCsv(report: ReportResponseDTO): string {
    const rows: string[] = [
      this.row(["LAPORAN KEUANGAN & REKAPITULASI SALDO"]),
      this.row(["Periode", report.periodLabel]),
      "",
      this.row(["1. RINGKASAN DANA MASUK"]),
      this.row(["No", "Tanggal", "Keterangan Pemasukan", "Sumber Dana", "Nominal (Rp)", "Catatan"]),
    ];

    if (report.cashIns.length === 0) {
      rows.push(this.row(["-", "-", "Belum ada data dana masuk", "-", 0, "-"]));
    } else {
      report.cashIns.forEach((ci, idx) => {
        rows.push(
          this.row([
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
    rows.push(this.row(["", "", "TOTAL DANA TERSEDIA", "", report.summary.totalCashIn, ""]));
    rows.push("");

    rows.push(this.row(["2. RINCIAN PENGELUARAN"]));
    rows.push(
      this.row([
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

    const totalReceipts = report.cashOuts.filter((c) => c.receipt).length;
    if (report.cashOuts.length === 0) {
      rows.push(this.row(["-", "-", "Belum ada data pengeluaran", "-", 0, 0, 0, "-", "-", "-"]));
    } else {
      report.cashOuts.forEach((co, idx) => {
        const bukti = co.receipt?.receiptNumber
          ? `Bukti ${co.receipt.receiptNumber} dari ${totalReceipts}`
          : "-";
        rows.push(
          this.row([
            idx + 1,
            formatDateId(co.transactionDate, true),
            co.description,
            co.category,
            co.amount,
            co.adminFee,
            co.totalAmount,
            bukti,
            co.receipt?.referenceNo ?? "",
            co.notes ?? "",
          ])
        );
      });
    }

    rows.push(
      this.row([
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
    rows.push("");

    rows.push(this.row(["3. REKAPITULASI SALDO AKHIR"]));
    rows.push(this.row(["Uraian", "Keterangan", "Nominal (Rp)"]));
    rows.push(this.row(["Total Dana Tersedia", "SUM(Dana Masuk)", report.summary.totalCashIn]));
    rows.push(this.row(["Total Pengeluaran", "SUM(Rincian Pengeluaran)", report.summary.totalCashOut]));
    rows.push(
      this.row([
        "Saldo Sisa dari Belanja",
        "SUM(Sub-Wallet / E-Wallet)",
        report.summary.totalSubWalletRemaining,
      ])
    );
    rows.push(
      this.row([
        "SISA SALDO AKHIR (TUNAI / REKENING)",
        "Dana Tersedia - Pengeluaran + Saldo Sisa dari Belanja",
        report.summary.finalBalance,
      ])
    );

    return "\uFEFF" + rows.join("\r\n");
  }

  async download(request: NextRequest) {
    try {
      const { searchParams } = new URL(request.url);
      const startDate = searchParams.get("startDate");
      const endDate = searchParams.get("endDate");
      const report = await this.model.generate(startDate, endDate);
      const safePeriod = (startDate || "semua") + (endDate ? `_sd_${endDate}` : "");

      return new NextResponse(this.buildCsv(report), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="Laporan_Keuangan_${safePeriod}.csv"`,
        },
      });
    } catch (error) {
      return this.handleError(error, "Gagal mengekspor CSV");
    }
  }
}

export const csvExportController = new CsvExportController();
