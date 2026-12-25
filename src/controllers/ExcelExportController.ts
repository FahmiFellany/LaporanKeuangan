import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import {
  COLORS,
  FINAL_BORDER,
  RUPIAH_NUM_FMT,
  THIN_BORDER,
  TOTAL_BORDER,
  TOTAL_COLS,
  addSectionBanner,
  autoFitWorksheetColumns,
  solidFill,
  styleRange,
} from "@/lib/excelStyles";
import { formatDateId } from "@/lib/format";
import { reportModel, ReportModel } from "@/models/ReportModel";
import type { ReportResponseDTO } from "@/models/types";

export class ExcelExportController extends BaseController {
  constructor(private readonly model: ReportModel = reportModel) {
    super();
  }

  private addReportTitle(ws: ExcelJS.Worksheet, report: ReportResponseDTO) {
    const titleRow = ws.addRow(["LAPORAN KEUANGAN & REKAPITULASI SALDO"]);
    titleRow.height = 34;
    ws.mergeCells(titleRow.number, 1, titleRow.number, TOTAL_COLS);
    styleRange(ws, titleRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.titleBg),
      font: { bold: true, size: 15, color: { argb: COLORS.white } },
      alignment: { vertical: "middle", horizontal: "center" },
    });

    const printedAt = formatDateId(new Date());
    const subRow = ws.addRow([
      `Periode Laporan: ${report.periodLabel}   •   Dicetak pada: ${printedAt}`,
    ]);
    subRow.height = 22;
    ws.mergeCells(subRow.number, 1, subRow.number, TOTAL_COLS);
    styleRange(ws, subRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.subtitleBg),
      font: { bold: true, size: 10.5, color: { argb: COLORS.textMuted } },
      alignment: { vertical: "middle", horizontal: "center" },
      border: { bottom: { style: "thin", color: { argb: COLORS.borderDark } } },
    });

    const spacer = ws.addRow([]);
    spacer.height = 10;
  }

  private addCashInSection(ws: ExcelJS.Worksheet, report: ReportResponseDTO) {
    addSectionBanner(
      ws,
      "1. RINGKASAN DANA MASUK",
      COLORS.emeraldBannerBg,
      COLORS.emeraldText
    );

    const headerRow = ws.addRow([
      "No",
      "Tanggal",
      "Keterangan Pemasukan",
      "",
      "Sumber Dana",
      "Nominal (Rp)",
      "",
      "Catatan",
      "",
    ]);
    headerRow.height = 26;
    ws.mergeCells(headerRow.number, 3, headerRow.number, 4);
    ws.mergeCells(headerRow.number, 6, headerRow.number, 7);
    ws.mergeCells(headerRow.number, 8, headerRow.number, 9);
    styleRange(ws, headerRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.tableHeaderBg),
      font: { bold: true, size: 10, color: { argb: COLORS.white } },
      alignment: { vertical: "middle", horizontal: "center", wrapText: true },
      border: THIN_BORDER,
    });

    if (report.cashIns.length === 0) {
      const emptyRow = ws.addRow(["-", "-", "Belum ada data dana masuk", "", "-", 0, "", "-", ""]);
      emptyRow.height = 22;
      ws.mergeCells(emptyRow.number, 3, emptyRow.number, 4);
      ws.mergeCells(emptyRow.number, 6, emptyRow.number, 7);
      ws.mergeCells(emptyRow.number, 8, emptyRow.number, 9);
      styleRange(ws, emptyRow.number, 1, TOTAL_COLS, {
        font: { italic: true, size: 10, color: { argb: COLORS.textMuted } },
        alignment: { vertical: "middle", horizontal: "center" },
        border: THIN_BORDER,
      });
      emptyRow.getCell(6).numFmt = RUPIAH_NUM_FMT;
      emptyRow.getCell(6).alignment = { vertical: "middle", horizontal: "right" };
    } else {
      report.cashIns.forEach((ci, idx) => {
        const tanggal = ci.isInitialBalance || !ci.date ? "-" : formatDateId(ci.date, true);
        const row = ws.addRow([
          idx + 1,
          tanggal,
          ci.description,
          "",
          ci.sourceAccount,
          ci.amount,
          "",
          ci.notes ?? "",
          "",
        ]);
        row.height = Math.max(22, Math.ceil((ci.description.length + (ci.notes?.length ?? 0)) / 55) * 16);
        ws.mergeCells(row.number, 3, row.number, 4);
        ws.mergeCells(row.number, 6, row.number, 7);
        ws.mergeCells(row.number, 8, row.number, 9);

        const bg = idx % 2 === 1 ? solidFill(COLORS.zebraBg) : solidFill(COLORS.white);
        styleRange(ws, row.number, 1, TOTAL_COLS, {
          fill: bg,
          font: { size: 10, color: { argb: COLORS.textDark } },
          border: THIN_BORDER,
          alignment: { vertical: "middle", horizontal: "left" },
        });

        row.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
        row.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
        row.getCell(3).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
        row.getCell(5).alignment = { vertical: "middle", horizontal: "left" };
        row.getCell(6).numFmt = RUPIAH_NUM_FMT;
        row.getCell(6).alignment = { vertical: "middle", horizontal: "right" };
        row.getCell(6).font = { name: "Calibri", bold: true, size: 10, color: { argb: COLORS.emeraldText } };
        row.getCell(8).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
      });
    }

    const totalRow = ws.addRow([
      "TOTAL DANA TERSEDIA",
      "",
      "",
      "",
      "",
      report.summary.totalCashIn,
      "",
      "",
      "",
    ]);
    totalRow.height = 25;
    ws.mergeCells(totalRow.number, 1, totalRow.number, 5);
    ws.mergeCells(totalRow.number, 6, totalRow.number, 7);
    ws.mergeCells(totalRow.number, 8, totalRow.number, 9);
    styleRange(ws, totalRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.emeraldTotalBg),
      font: { bold: true, size: 10.5, color: { argb: COLORS.emeraldText } },
      border: TOTAL_BORDER,
      alignment: { vertical: "middle", horizontal: "right" },
    });
    totalRow.getCell(6).numFmt = RUPIAH_NUM_FMT;

    const spacer = ws.addRow([]);
    spacer.height = 12;
  }

  private addCashOutSection(ws: ExcelJS.Worksheet, report: ReportResponseDTO) {
    addSectionBanner(
      ws,
      "2. RINCIAN PENGELUARAN",
      COLORS.indigoBannerBg,
      COLORS.indigoText
    );

    const headerRow = ws.addRow([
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
    headerRow.height = 26;
    styleRange(ws, headerRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.tableHeaderBg),
      font: { bold: true, size: 10, color: { argb: COLORS.white } },
      alignment: { vertical: "middle", horizontal: "center", wrapText: true },
      border: THIN_BORDER,
    });

    const totalReceipts = report.cashOuts.filter((c) => Boolean(c.receipt)).length;

    if (report.cashOuts.length === 0) {
      const emptyRow = ws.addRow(["-", "-", "Belum ada data pengeluaran", "-", 0, 0, 0, "-", "-"]);
      emptyRow.height = 22;
      styleRange(ws, emptyRow.number, 1, TOTAL_COLS, {
        font: { italic: true, size: 10, color: { argb: COLORS.textMuted } },
        alignment: { vertical: "middle", horizontal: "center" },
        border: THIN_BORDER,
      });
      [5, 6, 7].forEach((col) => {
        emptyRow.getCell(col).numFmt = RUPIAH_NUM_FMT;
        emptyRow.getCell(col).alignment = { vertical: "middle", horizontal: "right" };
      });
    } else {
      report.cashOuts.forEach((co, idx) => {
        const bukti = co.receipt?.receiptNumber
          ? `Bukti ${co.receipt.receiptNumber}/${totalReceipts}`
          : "-";
        const row = ws.addRow([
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
        row.height = Math.max(22, Math.ceil(Math.max(co.description.length, co.notes?.length ?? 0) / 36) * 16);

        const bg = idx % 2 === 1 ? solidFill(COLORS.zebraBg) : solidFill(COLORS.white);
        styleRange(ws, row.number, 1, TOTAL_COLS, {
          fill: bg,
          font: { size: 10, color: { argb: COLORS.textDark } },
          border: THIN_BORDER,
          alignment: { vertical: "middle", horizontal: "left" },
        });

        row.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
        row.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
        row.getCell(3).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
        row.getCell(4).alignment = { vertical: "middle", horizontal: "left" };
        [5, 6, 7].forEach((col) => {
          row.getCell(col).numFmt = RUPIAH_NUM_FMT;
          row.getCell(col).alignment = { vertical: "middle", horizontal: "right" };
        });
        row.getCell(7).font = { name: "Calibri", bold: true, size: 10, color: { argb: COLORS.roseText } };
        row.getCell(8).alignment = { vertical: "middle", horizontal: "center" };
        row.getCell(9).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
      });
    }

    const subtotalAmount = report.cashOuts.reduce((sum, co) => sum + co.amount, 0);
    const totalRow = ws.addRow([
      "TOTAL PENGELUARAN",
      "",
      "",
      "",
      subtotalAmount,
      report.summary.totalAdminFee,
      report.summary.totalCashOut,
      "",
      "",
    ]);
    totalRow.height = 25;
    ws.mergeCells(totalRow.number, 1, totalRow.number, 4);
    ws.mergeCells(totalRow.number, 8, totalRow.number, 9);
    styleRange(ws, totalRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.roseTotalBg),
      font: { bold: true, size: 10.5, color: { argb: COLORS.roseText } },
      border: TOTAL_BORDER,
      alignment: { vertical: "middle", horizontal: "right" },
    });
    [5, 6, 7].forEach((col) => {
      totalRow.getCell(col).numFmt = RUPIAH_NUM_FMT;
    });

    const spacer = ws.addRow([]);
    spacer.height = 12;
  }

  private addSubWalletSection(ws: ExcelJS.Worksheet, report: ReportResponseDTO) {
    addSectionBanner(
      ws,
      "3. RINCIAN SUB-WALLET / E-WALLET & PANJAR",
      COLORS.amberBannerBg,
      COLORS.amberText
    );

    if (report.subWallets.length === 0) {
      const noteRow = ws.addRow(["Tidak ada transaksi Sub-Wallet"]);
      noteRow.height = 22;
      ws.mergeCells(noteRow.number, 1, noteRow.number, TOTAL_COLS);
      styleRange(ws, noteRow.number, 1, TOTAL_COLS, {
        fill: solidFill(COLORS.zebraBg),
        font: { italic: true, size: 10, color: { argb: COLORS.textMuted } },
        alignment: { vertical: "middle", horizontal: "left", indent: 1 },
        border: THIN_BORDER,
      });

      const spacer = ws.addRow([]);
      spacer.height = 12;
      return;
    }

    const headerRow = ws.addRow([
      "No",
      "Nama Alokasi",
      "Dialokasikan (Rp)",
      "Terpakai Riil (Rp)",
      "Admin (Rp)",
      "Refund (Rp)",
      "Saldo Sisa (Rp)",
      "Status",
      "Catatan",
    ]);
    headerRow.height = 26;
    styleRange(ws, headerRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.tableHeaderBg),
      font: { bold: true, size: 10, color: { argb: COLORS.white } },
      alignment: { vertical: "middle", horizontal: "center", wrapText: true },
      border: THIN_BORDER,
    });

    report.subWallets.forEach((sw, idx) => {
      const row = ws.addRow([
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
      row.height = Math.max(22, Math.ceil((sw.notes?.length ?? 0) / 34) * 16);

      const bg = idx % 2 === 1 ? solidFill(COLORS.zebraBg) : solidFill(COLORS.white);
      styleRange(ws, row.number, 1, TOTAL_COLS, {
        fill: bg,
        font: { size: 10, color: { argb: COLORS.textDark } },
        border: THIN_BORDER,
        alignment: { vertical: "middle", horizontal: "left" },
      });

      row.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
      row.getCell(2).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
      [3, 4, 5, 6, 7].forEach((col) => {
        row.getCell(col).numFmt = RUPIAH_NUM_FMT;
        row.getCell(col).alignment = { vertical: "middle", horizontal: "right" };
      });
      row.getCell(7).font = { name: "Calibri", bold: true, size: 10, color: { argb: COLORS.amberText } };
      row.getCell(8).alignment = { vertical: "middle", horizontal: "center" };
      row.getCell(9).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    });

    const totalAllocated = report.subWallets.reduce((s, w) => s + w.allocatedAmount, 0);
    const totalUsed = report.subWallets.reduce((s, w) => s + w.usedAmount, 0);
    const totalSwAdmin = report.subWallets.reduce((s, w) => s + w.adminFeeAmount, 0);
    const totalRefund = report.subWallets.reduce((s, w) => s + w.refundedAmount, 0);

    const totalRow = ws.addRow([
      "TOTAL SUB-WALLET",
      "",
      totalAllocated,
      totalUsed,
      totalSwAdmin,
      totalRefund,
      report.summary.totalSubWalletRemaining,
      "",
      "",
    ]);
    totalRow.height = 25;
    ws.mergeCells(totalRow.number, 1, totalRow.number, 2);
    ws.mergeCells(totalRow.number, 8, totalRow.number, 9);
    styleRange(ws, totalRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.amberTotalBg),
      font: { bold: true, size: 10.5, color: { argb: COLORS.amberText } },
      border: TOTAL_BORDER,
      alignment: { vertical: "middle", horizontal: "right" },
    });
    [3, 4, 5, 6, 7].forEach((col) => {
      totalRow.getCell(col).numFmt = RUPIAH_NUM_FMT;
    });

    const spacer = ws.addRow([]);
    spacer.height = 12;
  }

  private addFinalSummarySection(ws: ExcelJS.Worksheet, report: ReportResponseDTO) {
    addSectionBanner(
      ws,
      "4. REKAPITULASI SALDO AKHIR",
      COLORS.titleBg,
      COLORS.white
    );

    const headerRow = ws.addRow([
      "Komponen",
      "",
      "",
      "Keterangan",
      "",
      "",
      "Nominal (Rp)",
      "",
      "",
    ]);
    headerRow.height = 25;
    ws.mergeCells(headerRow.number, 1, headerRow.number, 3);
    ws.mergeCells(headerRow.number, 4, headerRow.number, 6);
    ws.mergeCells(headerRow.number, 7, headerRow.number, 9);
    styleRange(ws, headerRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.tableHeaderBg),
      font: { bold: true, size: 10, color: { argb: COLORS.white } },
      alignment: { vertical: "middle", horizontal: "center" },
      border: THIN_BORDER,
    });

    const summaryRows: Array<{ label: string; desc: string; value: number; color: string }> = [
      {
        label: "Total Dana Tersedia",
        desc: "Akumulasi saldo awal & seluruh dana masuk periode laporan",
        value: report.summary.totalCashIn,
        color: COLORS.emeraldText,
      },
      {
        label: "Total Pengeluaran",
        desc: "Seluruh pengeluaran riil termasuk biaya admin yang digabung",
        value: report.summary.totalCashOut,
        color: COLORS.roseText,
      },
      {
        label: "Saldo Sisa dari Belanja",
        desc: "Total sisa Sub-Wallet / E-Wallet & Panjar",
        value: report.summary.totalSubWalletRemaining,
        color: COLORS.amberText,
      },
    ];

    summaryRows.forEach((item, idx) => {
      const row = ws.addRow([item.label, "", "", item.desc, "", "", item.value, "", ""]);
      row.height = 24;
      ws.mergeCells(row.number, 1, row.number, 3);
      ws.mergeCells(row.number, 4, row.number, 6);
      ws.mergeCells(row.number, 7, row.number, 9);
      const bg = idx % 2 === 1 ? solidFill(COLORS.zebraBg) : solidFill(COLORS.white);
      styleRange(ws, row.number, 1, TOTAL_COLS, {
        fill: bg,
        font: { size: 10, color: { argb: COLORS.textDark } },
        border: THIN_BORDER,
        alignment: { vertical: "middle", horizontal: "left" },
      });
      row.getCell(1).font = { name: "Calibri", bold: true, size: 10, color: { argb: COLORS.textDark } };
      row.getCell(4).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
      row.getCell(7).numFmt = RUPIAH_NUM_FMT;
      row.getCell(7).alignment = { vertical: "middle", horizontal: "right" };
      row.getCell(7).font = { name: "Calibri", bold: true, size: 10.5, color: { argb: item.color } };
    });

    const finalRow = ws.addRow([
      "SISA SALDO AKHIR (TUNAI / REKENING)",
      "",
      "",
      "Dana Tersedia − Pengeluaran + Saldo Sisa dari Belanja",
      "",
      "",
      report.summary.finalBalance,
      "",
      "",
    ]);
    finalRow.height = 28;
    ws.mergeCells(finalRow.number, 1, finalRow.number, 3);
    ws.mergeCells(finalRow.number, 4, finalRow.number, 6);
    ws.mergeCells(finalRow.number, 7, finalRow.number, 9);
    styleRange(ws, finalRow.number, 1, TOTAL_COLS, {
      fill: solidFill(COLORS.finalHighlightBg),
      font: { bold: true, size: 11, color: { argb: COLORS.finalHighlightText } },
      border: FINAL_BORDER,
      alignment: { vertical: "middle", horizontal: "left" },
    });
    finalRow.getCell(4).font = {
      name: "Calibri",
      italic: true,
      size: 10,
      color: { argb: COLORS.finalHighlightText },
    };
    finalRow.getCell(7).numFmt = RUPIAH_NUM_FMT;
    finalRow.getCell(7).alignment = { vertical: "middle", horizontal: "right" };
    finalRow.getCell(7).font = {
      name: "Calibri",
      bold: true,
      size: 12,
      color: { argb: COLORS.finalHighlightText },
    };
  }

  private async buildWorkbookBuffer(report: ReportResponseDTO): Promise<Uint8Array> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "ERP Laporan Keuangan";
    workbook.created = new Date();

    const ws = workbook.addWorksheet("Laporan Keuangan", {
      views: [{ showGridLines: true }],
      pageSetup: {
        paperSize: 9, // A4
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      },
    });

    this.addReportTitle(ws, report);
    this.addCashInSection(ws, report);
    this.addCashOutSection(ws, report);
    this.addSubWalletSection(ws, report);
    this.addFinalSummarySection(ws, report);

    autoFitWorksheetColumns(
      ws,
      [7, 16, 28, 22, 20, 18, 20, 16, 26],
      [10, 26, 44, 30, 26, 24, 26, 24, 42]
    );

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return new Uint8Array(arrayBuffer);
  }

  async download(request: NextRequest) {
    try {
      const { searchParams } = new URL(request.url);
      const startDate = searchParams.get("startDate");
      const endDate = searchParams.get("endDate");
      const report = await this.model.generate(startDate, endDate);

      const buffer = await this.buildWorkbookBuffer(report);
      const safePeriod = (startDate || "semua") + (endDate ? `_sd_${endDate}` : "");

      return new NextResponse(new Uint8Array(buffer), {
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
