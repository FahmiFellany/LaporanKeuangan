import type {
  CashInDTO,
  CashInInput,
  CashOutDTO,
  CashOutInput,
  ReceiptScanResultDTO,
  ReportResponseDTO,
  SubWalletDTO,
  SubWalletInput,
} from "@/models/types";

export class FinanceApiService {
  private async requestJson<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, init);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || "Permintaan ke server gagal");
    }
    return json as T;
  }

  getReport(startDate?: string, endDate?: string): Promise<ReportResponseDTO> {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    const q = params.toString() ? `?${params.toString()}` : "";
    return this.requestJson<ReportResponseDTO>(`/api/report${q}`, { cache: "no-store" });
  }

  saveCashIn(payload: CashInInput, id?: string): Promise<CashInDTO> {
    return this.requestJson<CashInDTO>(id ? `/api/cash-in/${id}` : "/api/cash-in", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  deleteCashIn(id: string): Promise<{ success: boolean }> {
    return this.requestJson<{ success: boolean }>(`/api/cash-in/${id}`, {
      method: "DELETE",
    });
  }

  saveCashOut(payload: CashOutInput, id?: string): Promise<CashOutDTO> {
    return this.requestJson<CashOutDTO>(id ? `/api/cash-out/${id}` : "/api/cash-out", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  deleteCashOut(id: string): Promise<{ success: boolean }> {
    return this.requestJson<{ success: boolean }>(`/api/cash-out/${id}`, {
      method: "DELETE",
    });
  }

  async uploadReceipt(file: File): Promise<{ fileUrl: string; filename: string }> {
    const formData = new FormData();
    formData.append("file", file);
    return this.requestJson<{ fileUrl: string; filename: string }>("/api/upload", {
      method: "POST",
      body: formData,
    });
  }

  async scanReceipt(file: File): Promise<ReceiptScanResultDTO> {
    const formData = new FormData();
    formData.append("file", file);
    return this.requestJson<ReceiptScanResultDTO>("/api/scan-receipt", {
      method: "POST",
      body: formData,
    });
  }

  getSubWallets(): Promise<SubWalletDTO[]> {
    return this.requestJson<SubWalletDTO[]>("/api/sub-wallets", { cache: "no-store" });
  }

  saveSubWallet(payload: SubWalletInput, id?: string): Promise<SubWalletDTO> {
    return this.requestJson<SubWalletDTO>(
      id ? `/api/sub-wallets/${id}` : "/api/sub-wallets",
      {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  }

  deleteSubWallet(id: string): Promise<{ success: boolean }> {
    return this.requestJson<{ success: boolean }>(`/api/sub-wallets/${id}`, {
      method: "DELETE",
    });
  }

  restoreBackup(
    payload: unknown
  ): Promise<{
    success: boolean;
    restored: { cashIns: number; cashOuts: number; subWallets: number; uploadedFiles: number };
  }> {
    return this.requestJson("/api/backup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }
}

export const financeApi = new FinanceApiService();
