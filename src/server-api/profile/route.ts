import { NextResponse } from "next/server";
import { db, isSupabaseConfigured } from "@/lib/db";

export async function GET() {
  try {
    const data = await db.getProfile();
    return NextResponse.json({
      ...data,
      isSupabaseConfigured: isSupabaseConfigured(),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to get profile" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const updated = await db.updateProfile("default-user", body);
    return NextResponse.json({
      ...updated,
      isSupabaseConfigured: isSupabaseConfigured(),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update profile" }, { status: 400 });
  }
}
