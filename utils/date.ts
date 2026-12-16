const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Formats a stored due date/time for display, e.g. "Dec 18, 6:00 PM".
 * Parses the strings by hand instead of using `new Date()`, so the output never
 * shifts with the viewer's timezone and stays safe during prerendering.
 */
export function formatDue(dueDate: string | null, dueTime: string | null): string | null {
  if (!dueDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate);
  if (!match) return null;

  const month = MONTHS[Number(match[2]) - 1];
  const day = Number(match[3]);
  if (!month || day < 1 || day > 31) return null;

  const datePart = `${month} ${day}`;
  const timePart = formatTime(dueTime);
  return timePart ? `${datePart}, ${timePart}` : datePart;
}

function formatTime(dueTime: string | null): string | null {
  if (!dueTime) return null;
  const match = /^(\d{2}):(\d{2})$/.exec(dueTime);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = match[2];
  if (hours > 23 || Number(minutes) > 59) return null;
  const suffix = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${minutes} ${suffix}`;
}

/** The user's local date as YYYY-MM-DD. Call from an event handler, not during render. */
export function localToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
