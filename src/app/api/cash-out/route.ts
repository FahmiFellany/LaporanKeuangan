import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await prisma.cashOut.findMany({
      include: {
        receipt: true,
        subWallet: { select: { id: true, name: true } },
      },
      orderBy: [{ transactionDate: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error("GET /api/cash-out error:", error);
    return NextResponse.json({ error: "Gagal mengambil data pengeluaran" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const description = String(body.description ?? "").trim();
    const category = String(body.category ?? "Lain-lain").trim();
    const amount = Math.round(Number(body.amount));
    const adminFee = Math.max(0, Math.round(Number(body.adminFee) || 0));
    const includeAdminInTotal =
      body.includeAdminInTotal === undefined ? true : Boolean(body.includeAdminInTotal);
    const totalAmount = includeAdminInTotal ? amount + adminFee : amount;
    const notes = body.notes ? String(body.notes).trim() : null;
    const subWalletId = body.subWalletId ? String(body.subWalletId) : null;
    const subWalletSyncMode = String(body.subWalletSyncMode ?? "none");

    if (!description) {
      return NextResponse.json({ error: "Keterangan pengeluaran wajib diisi" }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Nominal utama harus lebih besar dari Rp 0" }, { status: 400 });
    }
    if (!body.transactionDate) {
      return NextResponse.json({ error: "Tanggal transaksi wajib diisi" }, { status: 400 });
    }

    const transactionDate = new Date(`${body.transactionDate}T12:00:00.000`);
    if (Number.isNaN(transactionDate.getTime())) {
      return NextResponse.json({ error: "Format tanggal tidak valid" }, { status: 400 });
    }

    const receiptInput = body.receipt;
    const hasReceiptData =
      receiptInput &&
      (Boolean(receiptInput.merchantName?.trim()) ||
        Boolean(receiptInput.referenceNo?.trim()) ||
        Boolean(receiptInput.fileUrl?.trim()) ||
        (Array.isArray(receiptInput.items) && receiptInput.items.length > 0));

    const created = await prisma.$transaction(async (tx) => {
      let receiptId: string | null = null;

      if (hasReceiptData) {
        const currentReceiptCount = await tx.receipt.count();
        const itemsArray = Array.isArray(receiptInput.items)
          ? receiptInput.items
              .filter((it: { name?: string }) => it && String(it.name ?? "").trim())
              .map((it: { name: string; qty?: number; unitPrice?: number }) => {
                const qty = Math.max(1, Number(it.qty) || 1);
                const unitPrice = Math.max(0, Math.round(Number(it.unitPrice) || 0));
                return {
                  name: String(it.name).trim(),
                  qty,
                  unitPrice,
                  subtotal: qty * unitPrice,
                };
              })
          : [];

        const receipt = await tx.receipt.create({
          data: {
            receiptNumber: currentReceiptCount + 1,
            transactionType: String(receiptInput.transactionType || "Nota Pembelian Tunai"),
            merchantName: String(receiptInput.merchantName || description).trim(),
            merchantLocation: receiptInput.merchantLocation
              ? String(receiptInput.merchantLocation).trim()
              : null,
            sourceAccount: String(receiptInput.sourceAccount || "Rekening Bank").trim(),
            referenceNo: receiptInput.referenceNo
              ? String(receiptInput.referenceNo).trim()
              : null,
            qrisRefNo: receiptInput.qrisRefNo ? String(receiptInput.qrisRefNo).trim() : null,
            itemsJson: itemsArray.length > 0 ? JSON.stringify(itemsArray) : null,
            fileUrl: receiptInput.fileUrl ? String(receiptInput.fileUrl).trim() : null,
          },
        });
        receiptId = receipt.id;
      }

      if (subWalletId && (subWalletSyncMode === "allocate" || subWalletSyncMode === "use")) {
        const sw = await tx.subWallet.findUnique({ where: { id: subWalletId } });
        if (sw) {
          const allocatedAmount =
            subWalletSyncMode === "allocate" ? sw.allocatedAmount + amount : sw.allocatedAmount;
          const usedAmount =
            subWalletSyncMode === "use" ? sw.usedAmount + amount : sw.usedAmount;
          const adminFeeAmount =
            subWalletSyncMode === "use" ? sw.adminFeeAmount + adminFee : sw.adminFeeAmount;
          const remainingBalance =
            allocatedAmount - usedAmount - adminFeeAmount - sw.refundedAmount;

          await tx.subWallet.update({
            where: { id: subWalletId },
            data: {
              allocatedAmount,
              usedAmount,
              adminFeeAmount,
              remainingBalance,
            },
          });
        }
      }

      return tx.cashOut.create({
        data: {
          transactionDate,
          description,
          category: category || "Lain-lain",
          amount,
          adminFee,
          includeAdminInTotal,
          totalAmount,
          notes,
          receiptId,
          subWalletId,
        },
        include: {
          receipt: true,
          subWallet: { select: { id: true, name: true } },
        },
      });
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST /api/cash-out error:", error);
    return NextResponse.json({ error: "Gagal menyimpan pengeluaran" }, { status: 500 });
  }
}
