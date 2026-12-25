import { prisma } from "@/lib/prisma";
import { formatPeriodLabel, type ReportResponseDTO } from "@/lib/format";

function parseStartDate(dateStr?: string | null): Date | undefined {
  if (!dateStr) return undefined;
  const d = new Date(`${dateStr}T00:00:00.000`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function parseEndDate(dateStr?: string | null): Date | undefined {
  if (!dateStr) return undefined;
  const d = new Date(`${dateStr}T23:59:59.999`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export async function getReportData(
  startDate?: string | null,
  endDate?: string | null
): Promise<ReportResponseDTO> {
  const start = parseStartDate(startDate);
  const end = parseEndDate(endDate);

  const dateFilter =
    start || end
      ? {
          ...(start ? { gte: start } : {}),
          ...(end ? { lte: end } : {}),
        }
      : undefined;

  const [cashInsRaw, cashOutsRaw, subWalletsRaw] = await Promise.all([
    prisma.cashIn.findMany({
      where: dateFilter
        ? {
            OR: [{ isInitialBalance: true }, { date: null }, { date: dateFilter }],
          }
        : undefined,
      orderBy: [{ isInitialBalance: "desc" }, { date: "asc" }, { createdAt: "asc" }],
    }),
    prisma.cashOut.findMany({
      where: dateFilter ? { transactionDate: dateFilter } : undefined,
      include: {
        receipt: true,
        subWallet: {
          select: { id: true, name: true },
        },
      },
      orderBy: [{ transactionDate: "asc" }, { createdAt: "asc" }],
    }),
    prisma.subWallet.findMany({
      include: {
        _count: {
          select: { cashOuts: true },
        },
      },
      orderBy: [{ status: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  let receiptCounter = 0;
  const cashOuts = cashOutsRaw.map((co) => {
    let receipt = null;
    if (co.receipt) {
      receiptCounter += 1;
      receipt = {
        ...co.receipt,
        receiptNumber: receiptCounter,
        createdAt: co.receipt.createdAt.toISOString(),
      };
    }
    return {
      ...co,
      transactionDate: co.transactionDate.toISOString(),
      createdAt: co.createdAt.toISOString(),
      receipt,
    };
  });

  const cashIns = cashInsRaw.map((ci) => ({
    ...ci,
    date: ci.date ? ci.date.toISOString() : null,
    createdAt: ci.createdAt.toISOString(),
  }));

  const subWallets = subWalletsRaw.map((sw) => ({
    ...sw,
    createdAt: sw.createdAt.toISOString(),
    updatedAt: sw.updatedAt.toISOString(),
  }));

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
