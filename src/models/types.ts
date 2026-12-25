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

export interface CashInInput {
  isInitialBalance?: boolean;
  date?: string | null;
  description?: string;
  sourceAccount?: string;
  amount?: number;
  notes?: string | null;
}

export interface ReceiptInput {
  transactionType?: string;
  merchantName?: string;
  merchantLocation?: string | null;
  sourceAccount?: string;
  referenceNo?: string | null;
  qrisRefNo?: string | null;
  items?: Array<{ name?: string; qty?: number; unitPrice?: number }>;
  fileUrl?: string | null;
}

export interface CashOutInput {
  transactionDate?: string;
  description?: string;
  category?: string;
  amount?: number;
  adminFee?: number;
  includeAdminInTotal?: boolean;
  notes?: string | null;
  subWalletId?: string | null;
  subWalletSyncMode?: "none" | "allocate" | "use";
  receipt?: ReceiptInput | null;
}

export interface SubWalletInput {
  name?: string;
  allocatedAmount?: number;
  usedAmount?: number;
  adminFeeAmount?: number;
  refundedAmount?: number;
  status?: string;
  notes?: string | null;
  action?: "allocate" | "use" | "refund";
  amount?: number;
  adminFee?: number;
  appendNote?: string;
  autoCloseIfZero?: boolean;
}

export interface ScannedReceiptItem {
  name: string;
  qty: number;
  price: number;
}

export interface ReceiptScanResultDTO {
  detectedType: "CASH_IN" | "CASH_OUT";
  transactionDate: string | null;
  description: string;
  sourceAccount: string;
  amount: number;
  adminFee: number;
  category: string;
  transactionType: string;
  merchantName: string;
  merchantLocation: string | null;
  referenceNo: string | null;
  qrisRefNo: string | null;
  items: ScannedReceiptItem[];
  modelUsed: string;
}
