import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: "Activity name is required" }, { status: 400 });
    }

    const activity = await db.startActivity(
      "default-user",
      body.name.trim(),
      body.categoryId || null,
      body.description || null,
      body.startTime || null
    );

    return NextResponse.json({ activity }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to start activity" },
      { status: 400 }
    );
  }
}
