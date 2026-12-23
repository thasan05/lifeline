/**
 * Natural Language Activity Parser
 * Examples:
 * "Studied algorithms from 9 AM to 11 AM"
 * "Coding from 14:00 to 16:30"
 * "Gym from 6:30 PM to 8 PM"
 * "Read documentation for 2 hours"
 */
export interface ParsedActivityProposal {
  name: string;
  categorySuggestion?: string;
  startTime: string; // ISO
  endTime: string; // ISO
  durationMinutes: number;
}

export function parseNaturalLanguageActivity(
  input: string,
  referenceDate = new Date()
): ParsedActivityProposal | null {
  const text = input.trim();
  if (!text) return null;

  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, "0");
  const d = String(referenceDate.getDate()).padStart(2, "0");
  const datePrefix = `${y}-${m}-${d}`;

  // Pattern 1: "[Activity] from [Time] to [Time]"
  const fromToRegex = /^(.*?)\s+from\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s+to\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)$/i;
  const match = text.match(fromToRegex);

  if (match) {
    const activityName = match[1].trim();
    const timeStr1 = match[2].trim();
    const timeStr2 = match[3].trim();

    const startMinutes = parseTimeToMinutes(timeStr1);
    const endMinutes = parseTimeToMinutes(timeStr2);

    if (startMinutes !== null && endMinutes !== null) {
      // "from 9 to 5": the end is in the afternoon
      let finalEndMinutes = endMinutes;
      const hasMeridiem = /am|pm/i.test(timeStr2);
      if (finalEndMinutes <= startMinutes && !hasMeridiem && finalEndMinutes + 12 * 60 > startMinutes) {
        finalEndMinutes += 12 * 60;
      }

      const startDate = new Date(referenceDate);
      startDate.setHours(Math.floor(startMinutes / 60), startMinutes % 60, 0, 0);

      const endDate = new Date(referenceDate);
      endDate.setHours(Math.floor(finalEndMinutes / 60), finalEndMinutes % 60, 0, 0);

      // "from 11 PM to 7 AM" crosses midnight. It ended today if that time has passed, else tomorrow.
      if (endDate <= startDate) {
        if (endDate <= referenceDate) startDate.setDate(startDate.getDate() - 1);
        else endDate.setDate(endDate.getDate() + 1);
      }

      const durationMinutes = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 60000));

      return {
        name: activityName,
        startTime: startDate.toISOString(),
        endTime: endDate.toISOString(),
        durationMinutes,
      };
    }
  }

  // Pattern 2: "[Activity] for [N] hours / minutes"
  const forRegex = /^(.*?)\s+for\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|minutes?|mins?)$/i;
  const matchFor = text.match(forRegex);
  if (matchFor) {
    const activityName = matchFor[1].trim();
    const amount = parseFloat(matchFor[2]);
    const unit = matchFor[3].toLowerCase();

    const durationMinutes = unit.startsWith("h") ? Math.round(amount * 60) : Math.round(amount);
    const endDate = new Date(referenceDate);
    const startDate = new Date(endDate.getTime() - durationMinutes * 60000);

    return {
      name: activityName,
      startTime: startDate.toISOString(),
      endTime: endDate.toISOString(),
      durationMinutes,
    };
  }

  return null;
}

function parseTimeToMinutes(timeStr: string): number | null {
  const clean = timeStr.toLowerCase().trim();
  const isPM = clean.includes("pm");
  const isAM = clean.includes("am");
  const numPart = clean.replace(/(am|pm)/g, "").trim();

  const parts = numPart.split(":");
  let hours = parseInt(parts[0], 10);
  let minutes = parts.length > 1 ? parseInt(parts[1], 10) : 0;

  if (isNaN(hours) || isNaN(minutes)) return null;

  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;

  return hours * 60 + minutes;
}
