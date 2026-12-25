import { NextRequest } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import { subWalletModel, SubWalletModel } from "@/models/SubWalletModel";

export class SubWalletController extends BaseController {
  constructor(private readonly model: SubWalletModel = subWalletModel) {
    super();
  }

  async index() {
    try {
      const items = await this.model.findAll();
      return this.ok(items);
    } catch (error) {
      return this.handleError(error, "Gagal mengambil data Sub-Wallet");
    }
  }

  async store(request: NextRequest) {
    try {
      const body = await request.json();
      const created = await this.model.create(body);
      return this.created(created);
    } catch (error) {
      return this.handleError(error, "Gagal membuat Sub-Wallet");
    }
  }

  async update(request: NextRequest, id: string) {
    try {
      const body = await request.json();
      const updated = await this.model.update(id, body);
      return this.ok(updated);
    } catch (error) {
      return this.handleError(error, "Gagal memperbarui Sub-Wallet");
    }
  }

  async destroy(id: string) {
    try {
      await this.model.delete(id);
      return this.ok({ success: true });
    } catch (error) {
      return this.handleError(error, "Gagal menghapus Sub-Wallet");
    }
  }
}

export const subWalletController = new SubWalletController();
