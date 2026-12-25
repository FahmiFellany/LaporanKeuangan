import { prisma } from "@/lib/prisma";
import { ValidationError } from "@/models/errors";
import type { CashInDTO, CashInInput } from "@/models/types";

export class CashInModel {
  private serialize(row: {
    id: string;
    date: Date | null;
    isInitialBalance: boolean;
    description: string;
    sourceAccount: string;
    amount: number;
    notes: string | null;
    createdAt: Date;
  }): CashInDTO {
    return {
      ...row,
      date: row.date ? row.date.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private validatePayload(input: CashInInput) {
    const isInitialBalance = Boolean(input.isInitialBalance);
    const description = String(input.description ?? "").trim();
    const sourceAccount = String(input.sourceAccount ?? "Tunai").trim() || "Tunai";
    const amount = Math.round(Number(input.amount));
    const notes = input.notes ? String(input.notes).trim() : null;

    if (!description) {
      throw new ValidationError("Keterangan pemasukan wajib diisi");
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ValidationError("Nominal harus lebih besar dari Rp 0");
    }

    let date: Date | null = null;
    if (!isInitialBalance) {
      if (!input.date) {
        throw new ValidationError(
          "Tanggal wajib diisi untuk pemasukan selain Saldo Awal"
        );
      }
      date = new Date(`${input.date}T12:00:00.000`);
      if (Number.isNaN(date.getTime())) {
        throw new ValidationError("Format tanggal tidak valid");
      }
    }

    return { isInitialBalance, date, description, sourceAccount, amount, notes };
  }

  async findAll(dateFilter?: { gte?: Date; lte?: Date }): Promise<CashInDTO[]> {
    const rows = await prisma.cashIn.findMany({
      where: dateFilter
        ? {
            OR: [{ isInitialBalance: true }, { date: null }, { date: dateFilter }],
          }
        : undefined,
      orderBy: [{ isInitialBalance: "desc" }, { date: "asc" }, { createdAt: "asc" }],
    });
    return rows.map((row) => this.serialize(row));
  }

  async create(input: CashInInput): Promise<CashInDTO> {
    const data = this.validatePayload(input);
    const created = await prisma.cashIn.create({ data });
    return this.serialize(created);
  }

  async update(id: string, input: CashInInput): Promise<CashInDTO> {
    const data = this.validatePayload(input);
    const updated = await prisma.cashIn.update({ where: { id }, data });
    return this.serialize(updated);
  }

  async delete(id: string): Promise<void> {
    await prisma.cashIn.delete({ where: { id } });
  }
}

export const cashInModel = new CashInModel();
