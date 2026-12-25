import { formatPeriodLabel } from "@/lib/format";
import { cashInModel, CashInModel } from "@/models/CashInModel";
import { cashOutModel, CashOutModel } from "@/models/CashOutModel";
import { subWalletModel, SubWalletModel } from "@/models/SubWalletModel";
import type { ReportResponseDTO } from "@/models/types";

export class ReportModel {
  constructor(
    private readonly cashInRepo: CashInModel = cashInModel,
    private readonly cashOutRepo: CashOutModel = cashOutModel,
    private readonly subWalletRepo: SubWalletModel = subWalletModel
  ) {}

  private parseBoundDate(dateStr: string | null | undefined, endOfDay: boolean): Date | undefined {
    if (!dateStr) return undefined;
    const suffix = endOfDay ? "T23:59:59.999" : "T00:00:00.000";
    const parsed = new Date(`${dateStr}${suffix}`);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
  }

  async generate(
    startDate?: string | null,
    endDate?: string | null
  ): Promise<ReportResponseDTO> {
    const start = this.parseBoundDate(startDate, false);
    const end = this.parseBoundDate(endDate, true);
    const dateFilter =
      start || end ? { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } : undefined;

    const [cashIns, rawCashOuts, subWallets] = await Promise.all([
      this.cashInRepo.findAll(dateFilter),
      this.cashOutRepo.findAll(dateFilter),
      this.subWalletRepo.findAll(),
    ]);

    let receiptCounter = 0;
    const cashOuts = rawCashOuts.map((co) => {
      if (!co.receipt) return co;
      receiptCounter += 1;
      return {
        ...co,
        receipt: { ...co.receipt, receiptNumber: receiptCounter },
      };
    });

    const totalCashIn = cashIns.reduce((sum, item) => sum + item.amount, 0);
    const totalCashOut = cashOuts.reduce((sum, item) => sum + item.totalAmount, 0);
    const totalAdminFee = cashOuts.reduce((sum, item) => sum + item.adminFee, 0);
    const totalSubWalletRemaining = subWallets.reduce(
      (sum, item) => sum + item.remainingBalance,
      0
    );
    const finalBalance = totalCashIn - totalCashOut + totalSubWalletRemaining;

    return {
      periodLabel: formatPeriodLabel(startDate, endDate),
      startDate: startDate || null,
      endDate: endDate || null,
      cashIns,
      cashOuts,
      subWallets,
      summary: {
        totalCashIn,
        totalCashOut,
        totalAdminFee,
        totalSubWalletRemaining,
        finalBalance,
      },
    };
  }
}

export const reportModel = new ReportModel();
