// Calendar days in the browser's time zone, which is also how every time on screen is shown.
// Date.toISOString() gives the UTC day instead: in Dhaka that is the day before until 6 AM.

/** The local calendar day as YYYY-MM-DD */
export function localDateKey(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Local midnight at the start of a day, optionally some days earlier or later */
export function startOfLocalDay(date: Date = new Date(), offsetDays = 0): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offsetDays);
}
