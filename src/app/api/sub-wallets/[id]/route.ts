import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.subWallet.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Sub-Wallet tidak ditemukan" }, { status: 404 });
    }

    let name = body.name !== undefined ? String(body.name).trim() : existing.name;
    let allocatedAmount = existing.allocatedAmount;
    let usedAmount = existing.usedAmount;
    let adminFeeAmount = existing.adminFeeAmount;
    let refundedAmount = existing.refundedAmount;
    let status = body.status !== undefined ? String(body.status).trim() : existing.status;
    let notes =
      body.notes !== undefined
        ? body.notes
          ? String(body.notes).trim()
          : null
        : existing.notes;

    const action = body.action ? String(body.action) : null;
    if (action === "allocate") {
      const delta = Math.max(0, Math.round(Number(body.amount) || 0));
      allocatedAmount += delta;
    } else if (action === "use") {
      const delta = Math.max(0, Math.round(Number(body.amount) || 0));
      const feeDelta = Math.max(0, Math.round(Number(body.adminFee) || 0));
      usedAmount += delta;
      adminFeeAmount += feeDelta;
    } else if (action === "refund") {
      const delta = Math.max(0, Math.round(Number(body.amount) || 0));
      refundedAmount += delta;
    } else {
      if (body.allocatedAmount !== undefined) {
        allocatedAmount = Math.max(0, Math.round(Number(body.allocatedAmount) || 0));
      }
      if (body.usedAmount !== undefined) {
        usedAmount = Math.max(0, Math.round(Number(body.usedAmount) || 0));
      }
      if (body.adminFeeAmount !== undefined) {
        adminFeeAmount = Math.max(0, Math.round(Number(body.adminFeeAmount) || 0));
      }
      if (body.refundedAmount !== undefined) {
        refundedAmount = Math.max(0, Math.round(Number(body.refundedAmount) || 0));
      }
    }

    if (body.appendNote && String(body.appendNote).trim()) {
      const addition = String(body.appendNote).trim();
      notes = notes ? `${notes}\n${addition}` : addition;
    }

    if (!name) name = existing.name;
    const remainingBalance =
      allocatedAmount - usedAmount - adminFeeAmount - refundedAmount;

    if (body.autoCloseIfZero && remainingBalance === 0) {
      status = "Selesai";
    }

    const updated = await prisma.subWallet.update({
      where: { id },
      data: {
        name,
        allocatedAmount,
        usedAmount,
        adminFeeAmount,
        refundedAmount,
        remainingBalance,
        status: status === "Selesai" ? "Selesai" : "Aktif",
        notes,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/sub-wallets/[id] error:", error);
    return NextResponse.json({ error: "Gagal memperbarui Sub-Wallet" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.subWallet.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/sub-wallets/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus Sub-Wallet" }, { status: 500 });
  }
}
