import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { unlink } from "fs/promises";
import path from "path";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const item = await prisma.cashOut.findUnique({
      where: { id },
      include: {
        receipt: true,
        subWallet: { select: { id: true, name: true } },
      },
    });
    if (!item) {
      return NextResponse.json({ error: "Data pengeluaran tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json(item);
  } catch (error) {
    console.error("GET /api/cash-out/[id] error:", error);
    return NextResponse.json({ error: "Gagal mengambil detail pengeluaran" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.cashOut.findUnique({
      where: { id },
      include: { receipt: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Data pengeluaran tidak ditemukan" }, { status: 404 });
    }

    const description = String(body.description ?? existing.description).trim();
    const category = String(body.category ?? existing.category).trim();
    const amount = Math.round(Number(body.amount ?? existing.amount));
    const adminFee = Math.max(0, Math.round(Number(body.adminFee ?? existing.adminFee) || 0));
    const includeAdminInTotal =
      body.includeAdminInTotal === undefined
        ? existing.includeAdminInTotal
        : Boolean(body.includeAdminInTotal);
    const totalAmount = includeAdminInTotal ? amount + adminFee : amount;
    const notes = body.notes !== undefined ? (body.notes ? String(body.notes).trim() : null) : existing.notes;
    const subWalletId =
      body.subWalletId !== undefined
        ? body.subWalletId
          ? String(body.subWalletId)
          : null
        : existing.subWalletId;

    const transactionDate = body.transactionDate
      ? new Date(`${body.transactionDate}T12:00:00.000`)
      : existing.transactionDate;

    const receiptInput = body.receipt;
    const hasReceiptData =
      receiptInput &&
      (Boolean(receiptInput.merchantName?.trim()) ||
        Boolean(receiptInput.referenceNo?.trim()) ||
        Boolean(receiptInput.fileUrl?.trim()) ||
        (Array.isArray(receiptInput.items) && receiptInput.items.length > 0));

    const updated = await prisma.$transaction(async (tx) => {
      let receiptId = existing.receiptId;

      if (receiptInput !== undefined) {
        if (hasReceiptData) {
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

          const receiptPayload = {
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
          };

          if (existing.receiptId) {
            await tx.receipt.update({
              where: { id: existing.receiptId },
              data: receiptPayload,
            });
          } else {
            const count = await tx.receipt.count();
            const createdReceipt = await tx.receipt.create({
              data: {
                receiptNumber: count + 1,
                ...receiptPayload,
              },
            });
            receiptId = createdReceipt.id;
          }
        } else if (existing.receiptId && receiptInput === null) {
          await tx.cashOut.update({
            where: { id },
            data: { receiptId: null },
          });
          await tx.receipt.delete({ where: { id: existing.receiptId } });
          receiptId = null;
        }
      }

      return tx.cashOut.update({
        where: { id },
        data: {
          transactionDate,
          description,
          category,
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

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/cash-out/[id] error:", error);
    return NextResponse.json({ error: "Gagal memperbarui pengeluaran" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.cashOut.findUnique({
      where: { id },
      include: { receipt: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.cashOut.delete({ where: { id } });
      if (existing.receiptId) {
        await tx.receipt.delete({ where: { id: existing.receiptId } });
      }
    });

    if (existing.receipt?.fileUrl?.startsWith("/uploads/")) {
      const filename = path.basename(existing.receipt.fileUrl);
      const filePath = path.join(process.cwd(), "public", "uploads", filename);
      await unlink(filePath).catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/cash-out/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus pengeluaran" }, { status: 500 });
  }
}
