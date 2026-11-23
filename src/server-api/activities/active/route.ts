import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const active = await db.getActiveActivity();
    return NextResponse.json({ active });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch active activity" }, { status: 500 });
  }
}
