import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    if (date) {
      const journal = await db.getJournalForDate(date);
      return NextResponse.json({ journal });
    }
    const journals = await db.listJournals();
    return NextResponse.json({ journals });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch journal" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.journalDate) {
      return NextResponse.json({ error: "journalDate is required (YYYY-MM-DD)" }, { status: 400 });
    }
    const journal = await db.saveJournal("default-user", {
      journalDate: body.journalDate,
      accomplishments: body.accomplishments,
      learnings: body.learnings,
      improvements: body.improvements,
      notes: body.notes,
    });
    return NextResponse.json({ journal });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to save journal" }, { status: 400 });
  }
}
