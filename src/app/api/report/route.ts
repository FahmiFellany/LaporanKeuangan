import { NextRequest, NextResponse } from "next/server";
import { getReportData } from "@/lib/report";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const data = await getReportData(startDate, endDate);
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/report error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data laporan keuangan" },
      { status: 500 }
    );
  }
}
