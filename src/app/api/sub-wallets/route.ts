import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await prisma.subWallet.findMany({
      include: {
        _count: { select: { cashOuts: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error("GET /api/sub-wallets error:", error);
    return NextResponse.json({ error: "Gagal mengambil data Sub-Wallet" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const allocatedAmount = Math.max(0, Math.round(Number(body.allocatedAmount) || 0));
    const usedAmount = Math.max(0, Math.round(Number(body.usedAmount) || 0));
    const adminFeeAmount = Math.max(0, Math.round(Number(body.adminFeeAmount) || 0));
    const refundedAmount = Math.max(0, Math.round(Number(body.refundedAmount) || 0));
    const remainingBalance =
      allocatedAmount - usedAmount - adminFeeAmount - refundedAmount;
    const status = String(body.status || "Aktif").trim();
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!name) {
      return NextResponse.json(
        { error: "Nama Sub-Wallet / Alokasi wajib diisi" },
        { status: 400 }
      );
    }

    const created = await prisma.subWallet.create({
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

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST /api/sub-wallets error:", error);
    return NextResponse.json({ error: "Gagal membuat Sub-Wallet" }, { status: 500 });
  }
}
