import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const days = searchParams.get("days") ? parseInt(searchParams.get("days")!) : 365;
    const heatmap = await db.getHeatmapData("default-user", days);
    return NextResponse.json({ heatmap });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch heatmap" }, { status: 500 });
  }
}
