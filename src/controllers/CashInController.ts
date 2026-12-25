import { NextRequest } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import { cashInModel, CashInModel } from "@/models/CashInModel";

export class CashInController extends BaseController {
  constructor(private readonly model: CashInModel = cashInModel) {
    super();
  }

  async index() {
    try {
      const items = await this.model.findAll();
      return this.ok(items);
    } catch (error) {
      return this.handleError(error, "Gagal mengambil data dana masuk");
    }
  }

  async store(request: NextRequest) {
    try {
      const body = await request.json();
      const created = await this.model.create(body);
      return this.created(created);
    } catch (error) {
      return this.handleError(error, "Gagal menyimpan dana masuk");
    }
  }

  async update(request: NextRequest, id: string) {
    try {
      const body = await request.json();
      const updated = await this.model.update(id, body);
      return this.ok(updated);
    } catch (error) {
      return this.handleError(error, "Gagal memperbarui dana masuk");
    }
  }

  async destroy(id: string) {
    try {
      await this.model.delete(id);
      return this.ok({ success: true });
    } catch (error) {
      return this.handleError(error, "Gagal menghapus dana masuk");
    }
  }
}

export const cashInController = new CashInController();
