import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format duration in seconds into human-readable compact or verbose string
 * e.g. 3665s -> "1h 1m 5s" or "01:01:05" or "1h 1m"
 */
export function formatDuration(
  totalSeconds: number,
  options: { verbose?: boolean; includeSeconds?: boolean; compact?: boolean } = {}
): string {
  if (isNaN(totalSeconds) || totalSeconds < 0) totalSeconds = 0;
  totalSeconds = Math.floor(totalSeconds);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (options.compact) {
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    if (minutes > 0) {
      return `${minutes}m ${options.includeSeconds ? `${seconds}s` : ""}`.trim();
    }
    return `${seconds}s`;
  }

  if (options.verbose) {
    const parts = [];
    if (hours > 0) parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
    if (minutes > 0 || hours > 0) parts.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
    if (options.includeSeconds || (hours === 0 && minutes === 0)) {
      parts.push(`${seconds} ${seconds === 1 ? "second" : "seconds"}`);
    }
    return parts.join(" ") || "0 seconds";
  }

  // Digital clock format "00:00:00" or "00h 00m"
  const pad = (n: number) => n.toString().padStart(2, "0");
  if (options.includeSeconds !== false) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${hours}h ${pad(minutes)}m`;
}

/**
 * Calculate Project Age Breakdown from an initialization timestamp
 */
export function calculateProjectAge(initIsoString: string, currentTimestamp = Date.now()) {
  const initDate = new Date(initIsoString);
  const diffMs = Math.max(0, currentTimestamp - initDate.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const remainingAfterDays = totalSeconds % 86400;
  const hours = Math.floor(remainingAfterDays / 3600);
  const remainingAfterHours = remainingAfterDays % 3600;
  const minutes = Math.floor(remainingAfterHours / 60);
  const seconds = remainingAfterHours % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    totalSeconds,
    totalHours: totalSeconds / 3600,
    formatted: `${days} Days ${hours.toString().padStart(2, "0")}h ${minutes
      .toString()
      .padStart(2, "0")}m ${seconds.toString().padStart(2, "0")}s`,
  };
}
