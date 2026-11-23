import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: "New activity name is required" }, { status: 400 });
    }

    const result = await db.switchActivity(
      "default-user",
      body.name.trim(),
      body.categoryId || null,
      body.description || null
    );

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to switch activity" },
      { status: 400 }
    );
  }
}
