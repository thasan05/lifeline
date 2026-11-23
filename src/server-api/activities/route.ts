import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const categoryId = searchParams.get("categoryId") || undefined;
    const search = searchParams.get("search") || undefined;
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : 100;
    const offset = searchParams.get("offset") ? parseInt(searchParams.get("offset")!) : 0;

    const data = await db.listActivities("default-user", {
      startDate,
      endDate,
      categoryId,
      search,
      limit,
      offset,
    });

    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to list activities" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.name || !body.startTime || !body.endTime) {
      return NextResponse.json(
        { error: "Name, start time, and end time are required for manual activity entries" },
        { status: 400 }
      );
    }

    const activity = await db.createManualActivity("default-user", {
      name: body.name,
      categoryId: body.categoryId,
      description: body.description,
      startTime: body.startTime,
      endTime: body.endTime,
    });

    return NextResponse.json({ activity }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create activity" }, { status: 400 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: "Activity ID is required" }, { status: 400 });
    }

    const activity = await db.updateActivity(body.id, "default-user", {
      name: body.name,
      categoryId: body.categoryId,
      description: body.description,
      startTime: body.startTime,
      endTime: body.endTime,
    });

    return NextResponse.json({ activity });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update activity" }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Activity ID is required" }, { status: 400 });
    }

    await db.deleteActivity(id, "default-user");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete activity" }, { status: 400 });
  }
}
