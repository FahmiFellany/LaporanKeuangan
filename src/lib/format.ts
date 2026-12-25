export interface ReceiptItem {
  name: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

export interface ReceiptDTO {
  id: string;
  receiptNumber: number | null;
  transactionType: string;
  merchantName: string;
  merchantLocation: string | null;
  sourceAccount: string;
  referenceNo: string | null;
  qrisRefNo: string | null;
  itemsJson: string | null;
  fileUrl: string | null;
  createdAt: string;
}

export interface CashInDTO {
  id: string;
  date: string | null;
  isInitialBalance: boolean;
  description: string;
  sourceAccount: string;
  amount: number;
  notes: string | null;
  createdAt: string;
}

export interface SubWalletDTO {
  id: string;
  name: string;
  allocatedAmount: number;
  usedAmount: number;
  adminFeeAmount: number;
  refundedAmount: number;
  remainingBalance: number;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    cashOuts: number;
  };
}

export interface CashOutDTO {
  id: string;
  transactionDate: string;
  description: string;
  category: string;
  amount: number;
  adminFee: number;
  includeAdminInTotal: boolean;
  totalAmount: number;
  notes: string | null;
  receiptId: string | null;
  receipt: ReceiptDTO | null;
  subWalletId: string | null;
  subWallet: { id: string; name: string } | null;
  createdAt: string;
}

export interface ReportSummaryDTO {
  totalCashIn: number;
  totalCashOut: number;
  totalAdminFee: number;
  totalSubWalletRemaining: number;
  finalBalance: number;
}

export interface ReportResponseDTO {
  periodLabel: string;
  startDate: string | null;
  endDate: string | null;
  cashIns: CashInDTO[];
  cashOuts: CashOutDTO[];
  subWallets: SubWalletDTO[];
  summary: ReportSummaryDTO;
}

export function formatRupiah(amount: number): string {
  const isNegative = amount < 0;
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.abs(Math.round(amount)));
  return `${isNegative ? "-Rp " : "Rp "}${formatted}`;
}

export function formatRupiahAccounting(amount: number): string {
  if (amount < 0) {
    return `(Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Math.abs(Math.round(amount)))})`;
  }
  return formatRupiah(amount);
}

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTHS_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatDateId(dateInput: string | Date | null | undefined, shortMonth = false): string {
  if (!dateInput) return "-";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "-";
  const day = d.getDate();
  const month = shortMonth ? MONTHS_SHORT_ID[d.getMonth()] : MONTHS_ID[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatDateInputValue(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatPeriodLabel(startDate?: string | null, endDate?: string | null): string {
  if (!startDate && !endDate) return "Semua Periode";
  if (startDate && !endDate) return `Mulai ${formatDateId(startDate)}`;
  if (!startDate && endDate) return `Sampai ${formatDateId(endDate)}`;

  const s = new Date(`${startDate}T00:00:00`);
  const e = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return "Semua Periode";

  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    if (s.getDate() === e.getDate()) {
      return `${s.getDate()} ${MONTHS_ID[s.getMonth()]} ${s.getFullYear()}`;
    }
    return `${s.getDate()} – ${e.getDate()} ${MONTHS_ID[s.getMonth()]} ${s.getFullYear()}`;
  }
  if (s.getFullYear() === e.getFullYear()) {
    return `${s.getDate()} ${MONTHS_ID[s.getMonth()]} – ${e.getDate()} ${MONTHS_ID[e.getMonth()]} ${s.getFullYear()}`;
  }
  return `${formatDateId(s)} – ${formatDateId(e)}`;
}

export function parseReceiptItems(itemsJson: string | null | undefined): ReceiptItem[] {
  if (!itemsJson) return [];
  try {
    const parsed = JSON.parse(itemsJson);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === "object")
      .map((item) => {
        const qty = Number(item.qty) || 1;
        const unitPrice = Number(item.unitPrice) || 0;
        const subtotal = Number(item.subtotal) || qty * unitPrice;
        return {
          name: String(item.name ?? ""),
          qty,
          unitPrice,
          subtotal,
        };
      });
  } catch {
    return [];
  }
}

export function getDisplayFileUrl(fileUrl: string | null | undefined): string | null {
  if (!fileUrl) return null;
  if (fileUrl.startsWith("/uploads/")) {
    const filename = fileUrl.slice("/uploads/".length);
    return `/api/uploads/${encodeURIComponent(filename)}`;
  }
  return fileUrl;
}

export function isPdfUrl(fileUrl: string | null | undefined): boolean {
  if (!fileUrl) return false;
  return fileUrl.toLowerCase().split("?")[0].endsWith(".pdf");
}

export const EXPENSE_CATEGORIES = [
  "Konsumsi & Logistik",
  "Transportasi & BBM",
  "Operasional & Perlengkapan",
  "Belanja Bahan / Inventaris",
  "Top-up E-Wallet / Panjar",
  "Tagihan & Utilitas",
  "Jasa & Vendor",
  "Lain-lain",
] as const;

export const TRANSACTION_TYPES = [
  "QR Bayar",
  "Bayar Virtual Account",
  "Top-up E-Wallet",
  "Nota Pembelian Tunai",
  "Transfer Bank",
] as const;

export const SOURCE_ACCOUNTS = [
  "Tunai",
  "Rekening Bank",
  "Bank Mandiri",
  "BCA",
  "BRI",
  "BNI",
  "BSI",
  "ShopeePay",
  "OVO",
  "GoPay",
  "DANA",
] as const;
