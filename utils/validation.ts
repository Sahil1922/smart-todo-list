import { PRIORITIES } from "@/lib/constants";
import type { Priority } from "@/types/task";

export const LIMITS = {
  taskTitle: 200,
  taskDescription: 1000,
  listName: 50,
  categoryName: 30,
} as const;

/** Collapses whitespace, trims and caps length. For single-line fields. */
export function cleanLine(value: string, max: number): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

/** Trims and caps length but keeps line breaks. For descriptions. */
export function cleanMultiline(value: string, max: number): string | null {
  const cleaned = value.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
  return cleaned === "" ? null : cleaned;
}

/** True for a real calendar date in YYYY-MM-DD form. */
export function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = [31, year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
}

/** True for a 24-hour time in HH:MM form. */
export function isValidTime(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  return !!match && Number(match[1]) <= 23 && Number(match[2]) <= 59;
}

export function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value);
}
