import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const stopped = await db.stopActiveActivity("default-user", body?.customEndTime);
    if (!stopped) {
      return NextResponse.json({ message: "No active activity was running", activity: null });
    }
    return NextResponse.json({ activity: stopped });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to stop activity" },
      { status: 400 }
    );
  }
}
