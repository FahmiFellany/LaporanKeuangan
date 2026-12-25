import { NextRequest } from "next/server";
import { BaseController } from "@/controllers/BaseController";
import { reportModel, ReportModel } from "@/models/ReportModel";

export class ReportController extends BaseController {
  constructor(private readonly model: ReportModel = reportModel) {
    super();
  }

  async show(request: NextRequest) {
    try {
      const { searchParams } = new URL(request.url);
      const startDate = searchParams.get("startDate");
      const endDate = searchParams.get("endDate");
      const report = await this.model.generate(startDate, endDate);
      return this.ok(report);
    } catch (error) {
      return this.handleError(error, "Gagal memuat data laporan keuangan");
    }
  }
}

export const reportController = new ReportController();
