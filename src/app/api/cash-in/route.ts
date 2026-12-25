import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await prisma.cashIn.findMany({
      orderBy: [{ isInitialBalance: "desc" }, { date: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error("GET /api/cash-in error:", error);
    return NextResponse.json({ error: "Gagal mengambil data dana masuk" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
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
    if (!isInitialBalance) {
      if (!body.date) {
        return NextResponse.json(
          { error: "Tanggal wajib diisi untuk pemasukan selain Saldo Awal" },
          { status: 400 }
        );
      }
      parsedDate = new Date(`${body.date}T12:00:00.000`);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: "Format tanggal tidak valid" }, { status: 400 });
      }
    }

    const created = await prisma.cashIn.create({
      data: {
        date: parsedDate,
        isInitialBalance,
        description,
        sourceAccount: sourceAccount || "Tunai",
        amount,
        notes,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST /api/cash-in error:", error);
    return NextResponse.json({ error: "Gagal menyimpan dana masuk" }, { status: 500 });
  }
}
