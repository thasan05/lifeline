import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const { profile } = await db.getProfile();
    const metrics = await db.getDashboardMetrics("default-user", profile.timezone || "Asia/Dhaka");
    return NextResponse.json(metrics);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch dashboard metrics" }, { status: 500 });
  }
}
