import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const isInitialBalance = Boolean(body.isInitialBalance);
    const description = String(body.description ?? "").trim();
    const sourceAccount = String(body.sourceAccount ?? "Tunai").trim();
    const amount = Math.round(Number(body.amount));
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!description) {
      return NextResponse.json({ error: "Keterangan pemasukan wajib diisi" }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Nominal harus lebih besar dari Rp 0" }, { status: 400 });
    }

    let parsedDate: Date | null = null;
    if (!isInitialBalance && body.date) {
      parsedDate = new Date(`${body.date}T12:00:00.000`);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: "Format tanggal tidak valid" }, { status: 400 });
      }
    }

    const updated = await prisma.cashIn.update({
      where: { id },
      data: {
        date: parsedDate,
        isInitialBalance,
        description,
        sourceAccount: sourceAccount || "Tunai",
        amount,
        notes,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/cash-in/[id] error:", error);
    return NextResponse.json({ error: "Gagal memperbarui dana masuk" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.cashIn.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/cash-in/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus dana masuk" }, { status: 500 });
  }
}
