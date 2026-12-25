"use client";

import { jsPDF } from "jspdf";
import { formatDateId, formatRupiah, getDisplayFileUrl, isPdfUrl } from "@/lib/format";
import type { CashOutDTO } from "@/models/types";

export interface PdfGenerationResult {
  exported: boolean;
  count: number;
  filename?: string;
}

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

const MAX_CANVAS_DIM = 1800;

function sanitizeFilenameSegment(label: string): string {
  const cleaned = label
    .replace(/[–—]/g, "-")
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return cleaned || "Semua-Periode";
}

async function loadImageAsJpegDataUrl(url: string): Promise<LoadedImage | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Gagal memuat gambar struk"));
        el.src = objectUrl;
      });

      const scale = Math.min(1, MAX_CANVAS_DIM / Math.max(img.naturalWidth, img.naturalHeight));
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      return {
        dataUrl: canvas.toDataURL("image/jpeg", 0.9),
        width,
        height,
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

export async function downloadReceiptsPdf(
  cashOuts: CashOutDTO[],
  periodLabel: string,
  onProgress?: (current: number, total: number) => void
): Promise<PdfGenerationResult> {
  const withReceipts = cashOuts.filter((co) => Boolean(co.receipt));
  if (withReceipts.length === 0) {
    return { exported: false, count: 0 };
  }

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 15;
  const marginTop = 14;
  const marginBottom = 14;
  const contentWidth = pageWidth - marginX * 2; // 180 mm

  const total = withReceipts.length;

  for (let i = 0; i < total; i += 1) {
    const co = withReceipts[i];
    const receipt = co.receipt!;
    onProgress?.(i + 1, total);

    if (i > 0) {
      doc.addPage("a4", "portrait");
    }

    // --- 1. BAGIAN ATAS: Header Ringkas ---
    const receiptNo = receipt.receiptNumber ?? i + 1;
    const dateText = formatDateId(co.transactionDate);
    const headerTitle = `Bukti ${receiptNo} dari ${total}   |   ${dateText}`;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12.5);
    doc.setTextColor(15, 23, 42); // Slate 900
    doc.text(headerTitle, marginX, marginTop + 5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139); // Slate 500
    doc.text(periodLabel, pageWidth - marginX, marginTop + 5, { align: "right" });

    const headerDividerY = marginTop + 9.5;
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.5);
    doc.line(marginX, headerDividerY, pageWidth - marginX, headerDividerY);

    // --- 2. HITUNG TINGGI BAGIAN BAWAH (Keterangan Ringkas) ---
    const labelWidth = 34;
    const valueWidth = contentWidth - labelWidth - 10; // padding kiri/kanan 5mm

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const descLines = doc.splitTextToSize(co.description || "-", valueWidth) as string[];
    const noteText = co.notes?.trim() || "";
    const noteLines = noteText
      ? (doc.splitTextToSize(noteText, valueWidth) as string[])
      : [];

    const lineHeight = 5.2;
    const footerPaddingY = 5;
    const rowGap = 2.4;

    const descHeight = Math.max(1, descLines.length) * lineHeight;
    const totalHeight = lineHeight;
    const noteHeight = noteLines.length > 0 ? noteLines.length * lineHeight + rowGap : 0;
    const footerBoxHeight =
      footerPaddingY * 2 + descHeight + rowGap + totalHeight + noteHeight;
    const footerBoxY = pageHeight - marginBottom - footerBoxHeight;

    // --- 3. BAGIAN TENGAH: Gambar Struk Utama (Proportional & Centered) ---
    const frameY = headerDividerY + 5;
    const frameHeight = Math.max(80, footerBoxY - 6 - frameY);
    const framePadding = 3.5;
    const innerWidth = contentWidth - framePadding * 2;
    const innerHeight = frameHeight - framePadding * 2;

    // Bingkai tipis rapi
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225); // Slate 300
    doc.setLineWidth(0.35);
    doc.roundedRect(marginX, frameY, contentWidth, frameHeight, 2.5, 2.5, "FD");

    const fileUrl = getDisplayFileUrl(receipt.fileUrl);
    const isPdfAttachment = isPdfUrl(receipt.fileUrl);

    if (fileUrl && !isPdfAttachment) {
      const loaded = await loadImageAsJpegDataUrl(fileUrl);
      if (loaded) {
        const scale = Math.min(innerWidth / loaded.width, innerHeight / loaded.height);
        const drawW = loaded.width * scale;
        const drawH = loaded.height * scale;
        const drawX = marginX + (contentWidth - drawW) / 2;
        const drawY = frameY + (frameHeight - drawH) / 2;

        doc.addImage(loaded.dataUrl, "JPEG", drawX, drawY, drawW, drawH, undefined, "FAST");
      } else {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(10);
        doc.setTextColor(148, 163, 184);
        doc.text(
          "Gambar struk tidak dapat dimuat.",
          pageWidth / 2,
          frameY + frameHeight / 2,
          { align: "center" }
        );
      }
    } else if (isPdfAttachment) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(51, 65, 85);
      doc.text(
        "Lampiran Berbentuk Dokumen PDF",
        pageWidth / 2,
        frameY + frameHeight / 2 - 4,
        { align: "center" }
      );
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      const pdfName = receipt.fileUrl?.split("/").pop() || "dokumen.pdf";
      doc.text(
        `File: ${pdfName}`,
        pageWidth / 2,
        frameY + frameHeight / 2 + 3,
        { align: "center" }
      );
    } else {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      doc.setTextColor(148, 163, 184);
      doc.text(
        "Belum ada foto struk yang diunggah untuk transaksi ini.",
        pageWidth / 2,
        frameY + frameHeight / 2,
        { align: "center" }
      );
    }

    // --- 4. BAGIAN BAWAH: Kotak Keterangan Ringkas ---
    doc.setFillColor(248, 250, 252); // Slate 50
    doc.setDrawColor(203, 213, 225); // Slate 300
    doc.setLineWidth(0.35);
    doc.roundedRect(marginX, footerBoxY, contentWidth, footerBoxHeight, 2.5, 2.5, "FD");

    const textStartX = marginX + 5;
    const valueStartX = textStartX + labelWidth;
    let cursorY = footerBoxY + footerPaddingY + 3.6;

    // Baris 1: Keterangan
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105); // Slate 600
    doc.text("Keterangan", textStartX, cursorY);
    doc.text(":", valueStartX - 3, cursorY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(descLines, valueStartX, cursorY);
    cursorY += descHeight + rowGap;

    // Baris 2: Total Nominal
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text("Total Nominal", textStartX, cursorY);
    doc.text(":", valueStartX - 3, cursorY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(159, 18, 57); // Rose 800
    doc.text(formatRupiah(co.totalAmount), valueStartX, cursorY);
    cursorY += totalHeight + rowGap;

    // Baris 3: Catatan (jika ada)
    if (noteLines.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text("Catatan", textStartX, cursorY);
      doc.text(":", valueStartX - 3, cursorY);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text(noteLines, valueStartX, cursorY);
    }
  }

  const filename = `Lampiran-Bukti-Struk-${sanitizeFilenameSegment(periodLabel)}.pdf`;
  doc.save(filename);
  return { exported: true, count: total, filename };
}
