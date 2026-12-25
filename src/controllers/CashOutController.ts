import { NextRequest } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import { cashOutModel, CashOutModel } from "@/models/CashOutModel";

export class CashOutController extends BaseController {
  constructor(private readonly model: CashOutModel = cashOutModel) {
    super();
  }

  async index() {
    try {
      const items = await this.model.findAll();
      return this.ok(items);
    } catch (error) {
      return this.handleError(error, "Gagal mengambil data pengeluaran");
    }
  }

  async show(id: string) {
    try {
      const item = await this.model.findById(id);
      return this.ok(item);
    } catch (error) {
      return this.handleError(error, "Gagal mengambil detail pengeluaran");
    }
  }

  async store(request: NextRequest) {
    try {
      const body = await request.json();
      const created = await this.model.create(body);
      return this.created(created);
    } catch (error) {
      return this.handleError(error, "Gagal menyimpan pengeluaran");
    }
  }

  async update(request: NextRequest, id: string) {
    try {
      const body = await request.json();
      const updated = await this.model.update(id, body);
      return this.ok(updated);
    } catch (error) {
      return this.handleError(error, "Gagal memperbarui pengeluaran");
    }
  }

  async destroy(id: string) {
    try {
      await this.model.delete(id);
      return this.ok({ success: true });
    } catch (error) {
      return this.handleError(error, "Gagal menghapus pengeluaran");
    }
  }
}

export const cashOutController = new CashOutController();
