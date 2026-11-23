import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format") || "json";
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;

    const { activities } = await db.listActivities("default-user", {
      startDate,
      endDate,
      limit: 100000,
    });

    const { profile, settings } = await db.getProfile();
    const journals = await db.listJournals("default-user", 1000);
    const categories = await db.listCategories();

    if (format === "csv") {
      const headers = [
        "Activity ID",
        "Activity Name",
        "Category",
        "Start Time (UTC)",
        "End Time (UTC)",
        "Duration (Seconds)",
        "Duration (Formatted)",
        "Description",
      ];

      const rows = activities.map((act) => {
        const durSec = act.duration_seconds || 0;
        const durFormatted = `${Math.floor(durSec / 3600)}h ${Math.floor((durSec % 3600) / 60)}m ${durSec % 60}s`;
        const escapeCsv = (str: string | null | undefined) => {
          if (!str) return '""';
          return `"${str.replace(/"/g, '""')}"`;
        };

        return [
          escapeCsv(act.id),
          escapeCsv(act.name),
          escapeCsv(act.category?.name || "Uncategorized"),
          escapeCsv(act.start_time),
          escapeCsv(act.end_time || "Running"),
          durSec,
          escapeCsv(durFormatted),
          escapeCsv(act.description || ""),
        ].join(",");
      });

      const csvContent = [headers.join(","), ...rows].join("\n");
      const filename = `lifeline-export-${new Date().toISOString().split("T")[0]}.csv`;

      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    // Default JSON export
    const payload = {
      exported_at: new Date().toISOString(),
      project_settings: settings,
      user_profile: profile,
      categories,
      activities_count: activities.length,
      activities,
      daily_journals: journals,
    };

    const filename = `lifeline-backup-${new Date().toISOString().split("T")[0]}.json`;
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to export data" }, { status: 500 });
  }
}
