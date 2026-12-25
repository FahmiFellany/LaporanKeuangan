import { prisma } from "@/lib/prisma";
import { NotFoundError, ValidationError } from "@/models/errors";
import type { SubWalletDTO, SubWalletInput } from "@/models/types";

export class SubWalletModel {
  static calculateRemaining(
    allocatedAmount: number,
    usedAmount: number,
    adminFeeAmount: number,
    refundedAmount: number
  ): number {
    return allocatedAmount - usedAmount - adminFeeAmount - refundedAmount;
  }

  private serialize(row: {
    id: string;
    name: string;
    allocatedAmount: number;
    usedAmount: number;
    adminFeeAmount: number;
    refundedAmount: number;
    remainingBalance: number;
    status: string;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
    _count?: { cashOuts: number };
  }): SubWalletDTO {
    return {
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async findAll(): Promise<SubWalletDTO[]> {
    const rows = await prisma.subWallet.findMany({
      include: { _count: { select: { cashOuts: true } } },
      orderBy: [{ status: "asc" }, { createdAt: "asc" }],
    });
    return rows.map((row) => this.serialize(row));
  }

  async create(input: SubWalletInput): Promise<SubWalletDTO> {
    const name = String(input.name ?? "").trim();
    if (!name) {
      throw new ValidationError("Nama Sub-Wallet / Alokasi wajib diisi");
    }

    const allocatedAmount = Math.max(0, Math.round(Number(input.allocatedAmount) || 0));
    const usedAmount = Math.max(0, Math.round(Number(input.usedAmount) || 0));
    const adminFeeAmount = Math.max(0, Math.round(Number(input.adminFeeAmount) || 0));
    const refundedAmount = Math.max(0, Math.round(Number(input.refundedAmount) || 0));
    const remainingBalance = SubWalletModel.calculateRemaining(
      allocatedAmount,
      usedAmount,
      adminFeeAmount,
      refundedAmount
    );

    const created = await prisma.subWallet.create({
      data: {
        name,
        allocatedAmount,
        usedAmount,
        adminFeeAmount,
        refundedAmount,
        remainingBalance,
        status: input.status === "Selesai" ? "Selesai" : "Aktif",
        notes: input.notes ? String(input.notes).trim() : null,
      },
      include: { _count: { select: { cashOuts: true } } },
    });

    return this.serialize(created);
  }

  async update(id: string, input: SubWalletInput): Promise<SubWalletDTO> {
    const existing = await prisma.subWallet.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Sub-Wallet tidak ditemukan");

    let name = input.name !== undefined ? String(input.name).trim() : existing.name;
    let allocatedAmount = existing.allocatedAmount;
    let usedAmount = existing.usedAmount;
    let adminFeeAmount = existing.adminFeeAmount;
    let refundedAmount = existing.refundedAmount;
    let status = input.status !== undefined ? String(input.status).trim() : existing.status;
    let notes =
      input.notes !== undefined
        ? input.notes
          ? String(input.notes).trim()
          : null
        : existing.notes;

    if (input.action === "allocate") {
      allocatedAmount += Math.max(0, Math.round(Number(input.amount) || 0));
    } else if (input.action === "use") {
      usedAmount += Math.max(0, Math.round(Number(input.amount) || 0));
      adminFeeAmount += Math.max(0, Math.round(Number(input.adminFee) || 0));
    } else if (input.action === "refund") {
      refundedAmount += Math.max(0, Math.round(Number(input.amount) || 0));
    } else {
      if (input.allocatedAmount !== undefined) {
        allocatedAmount = Math.max(0, Math.round(Number(input.allocatedAmount) || 0));
      }
      if (input.usedAmount !== undefined) {
        usedAmount = Math.max(0, Math.round(Number(input.usedAmount) || 0));
      }
      if (input.adminFeeAmount !== undefined) {
        adminFeeAmount = Math.max(0, Math.round(Number(input.adminFeeAmount) || 0));
      }
      if (input.refundedAmount !== undefined) {
        refundedAmount = Math.max(0, Math.round(Number(input.refundedAmount) || 0));
      }
    }

    if (input.appendNote && String(input.appendNote).trim()) {
      const addition = String(input.appendNote).trim();
      notes = notes ? `${notes}\n${addition}` : addition;
    }

    if (!name) name = existing.name;
    const remainingBalance = SubWalletModel.calculateRemaining(
      allocatedAmount,
      usedAmount,
      adminFeeAmount,
      refundedAmount
    );

    if (input.autoCloseIfZero && remainingBalance === 0) {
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
      include: { _count: { select: { cashOuts: true } } },
    });

    return this.serialize(updated);
  }

  async delete(id: string): Promise<void> {
    await prisma.subWallet.delete({ where: { id } });
  }
}

export const subWalletModel = new SubWalletModel();
