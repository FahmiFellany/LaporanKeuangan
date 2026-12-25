import type ExcelJS from "exceljs";

export const RUPIAH_NUM_FMT = '"Rp" #,##0';
export const TOTAL_COLS = 9;

export const COLORS = {
  titleBg: "FF1E293B", // Slate 800
  subtitleBg: "FFF1F5F9", // Slate 100
  tableHeaderBg: "FF1E3A5F", // Deep Navy
  zebraBg: "FFF8FAFC", // Slate 50
  white: "FFFFFFFF",
  borderLight: "FFCBD5E1", // Slate 300
  borderDark: "FF334155", // Slate 700
  textDark: "FF0F172A", // Slate 900
  textMuted: "FF475569", // Slate 600
  emeraldBannerBg: "FFD1FAE5",
  emeraldTotalBg: "FFECFDF5",
  emeraldText: "FF065F46",
  indigoBannerBg: "FFE0E7FF",
  indigoText: "FF312E81",
  roseTotalBg: "FFFFF1F2",
  roseText: "FF9F1239",
  amberBannerBg: "FFFEF3C7",
  amberTotalBg: "FFFFFBEB",
  amberText: "FF92400E",
  finalHighlightBg: "FFDCFCE7",
  finalHighlightText: "FF064E3B",
} as const;

export const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: COLORS.borderLight } },
  left: { style: "thin", color: { argb: COLORS.borderLight } },
  bottom: { style: "thin", color: { argb: COLORS.borderLight } },
  right: { style: "thin", color: { argb: COLORS.borderLight } },
};

export const TOTAL_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: COLORS.borderDark } },
  left: { style: "thin", color: { argb: COLORS.borderLight } },
  bottom: { style: "double", color: { argb: COLORS.borderDark } },
  right: { style: "thin", color: { argb: COLORS.borderLight } },
};

export const FINAL_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "medium", color: { argb: COLORS.finalHighlightText } },
  left: { style: "thin", color: { argb: COLORS.finalHighlightText } },
  bottom: { style: "double", color: { argb: COLORS.finalHighlightText } },
  right: { style: "thin", color: { argb: COLORS.finalHighlightText } },
};

export function solidFill(argb: string): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb } };
}

export function styleRange(
  ws: ExcelJS.Worksheet,
  rowNum: number,
  startCol: number,
  endCol: number,
  style: {
    fill?: ExcelJS.Fill;
    font?: Partial<ExcelJS.Font>;
    alignment?: Partial<ExcelJS.Alignment>;
    border?: Partial<ExcelJS.Borders>;
    numFmt?: string;
  }
) {
  for (let col = startCol; col <= endCol; col += 1) {
    const cell = ws.getRow(rowNum).getCell(col);
    if (style.fill) cell.fill = style.fill;
    if (style.font) cell.font = { name: "Calibri", ...style.font };
    if (style.alignment) cell.alignment = style.alignment;
    if (style.border) cell.border = style.border;
    if (style.numFmt) cell.numFmt = style.numFmt;
  }
}

export function addSectionBanner(
  ws: ExcelJS.Worksheet,
  title: string,
  bgArgb: string,
  textArgb: string
): number {
  const row = ws.addRow([title]);
  row.height = 24;
  ws.mergeCells(row.number, 1, row.number, TOTAL_COLS);
  styleRange(ws, row.number, 1, TOTAL_COLS, {
    fill: solidFill(bgArgb),
    font: { bold: true, size: 11, color: { argb: textArgb } },
    alignment: { vertical: "middle", horizontal: "left", indent: 1 },
    border: THIN_BORDER,
  });
  return row.number;
}

export function autoFitWorksheetColumns(
  ws: ExcelJS.Worksheet,
  minWidths: number[],
  maxWidths: number[]
) {
  const widths = [...minWidths];

  ws.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      if (colNumber < 1 || colNumber > TOTAL_COLS) return;
      if (cell.isMerged) return;

      let text = "";
      if (typeof cell.value === "number") {
        text = `Rp ${Math.round(cell.value).toLocaleString("id-ID")}`;
      } else if (cell.value !== null && cell.value !== undefined) {
        text = String(cell.value);
      }

      const longestLine = text
        .split("\n")
        .reduce((max, line) => Math.max(max, line.length), 0);

      const padded = longestLine + 5;
      widths[colNumber - 1] = Math.max(widths[colNumber - 1], padded);
    });
  });

  for (let idx = 0; idx < TOTAL_COLS; idx += 1) {
    const clamped = Math.min(maxWidths[idx], Math.max(minWidths[idx], widths[idx]));
    ws.getColumn(idx + 1).width = clamped;
  }
}
