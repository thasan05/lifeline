import { Activity } from "./types";

export interface TimeGap {
  startTime: string; // ISO
  endTime: string; // ISO
  durationMinutes: number;
  formattedDuration: string;
}

/**
 * Identify gaps between activities for a specific day
 * Never creates records automatically; returns clean proposals for user review.
 */
export function detectTimeGaps(
  activities: Activity[],
  dayStartIso: string,
  dayEndIso: string,
  minGapMinutes = 15
): TimeGap[] {
  if (!activities || activities.length === 0) {
    const startMs = new Date(dayStartIso).getTime();
    const endMs = new Date(dayEndIso).getTime();
    const durationMinutes = Math.floor((endMs - startMs) / 60000);
    if (durationMinutes >= minGapMinutes) {
      return [
        {
          startTime: dayStartIso,
          endTime: dayEndIso,
          durationMinutes,
          formattedDuration: `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`,
        },
      ];
    }
    return [];
  }

  // Sort activities chronologically by start time
  const sorted = [...activities].sort(
    (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
  );

  const gaps: TimeGap[] = [];
  let pointerMs = new Date(dayStartIso).getTime();
  const dayEndMs = new Date(dayEndIso).getTime();

  for (const act of sorted) {
    const actStartMs = new Date(act.start_time).getTime();
    const actEndMs = act.end_time ? new Date(act.end_time).getTime() : Date.now();

    if (actStartMs > pointerMs) {
      const gapDurationMinutes = Math.floor((actStartMs - pointerMs) / 60000);
      if (gapDurationMinutes >= minGapMinutes) {
        gaps.push({
          startTime: new Date(pointerMs).toISOString(),
          endTime: new Date(actStartMs).toISOString(),
          durationMinutes: gapDurationMinutes,
          formattedDuration: `${Math.floor(gapDurationMinutes / 60)}h ${gapDurationMinutes % 60}m`,
        });
      }
    }

    if (actEndMs > pointerMs) {
      pointerMs = actEndMs;
    }
  }

  // Check tail gap until dayEnd
  if (dayEndMs > pointerMs) {
    const tailGapMinutes = Math.floor((dayEndMs - pointerMs) / 60000);
    if (tailGapMinutes >= minGapMinutes) {
      gaps.push({
        startTime: new Date(pointerMs).toISOString(),
        endTime: new Date(dayEndMs).toISOString(),
        durationMinutes: tailGapMinutes,
        formattedDuration: `${Math.floor(tailGapMinutes / 60)}h ${tailGapMinutes % 60}m`,
      });
    }
  }

  return gaps;
}
