import { DEFAULT_CATEGORIES, MAX_INPUT_LENGTH } from "@/lib/constants";
import type { ExtractedTask, ExtractRequest } from "@/types/ai";
import { cleanLine, cleanMultiline, isPriority, isValidDate, isValidTime, LIMITS } from "@/utils/validation";
import { CHAT_DATE_LINE } from "@/utils/whatsapp";
import { MAX_EXTRACTED_TASKS } from "./prompt";

const MAX_CUSTOM_CATEGORIES = 50;
const TITLE_MAX = 120;

// ---------- Request validation ----------

export type RequestCheck =
  | { ok: true; value: { text: string; today: string; categories: string[] } }
  | { ok: false; message: string };

/** Validates the client's request body. Never trust it: it comes from the browser. */
export function validateExtractRequest(body: unknown): RequestCheck {
  if (!body || typeof body !== "object") return { ok: false, message: "Request body must be a JSON object." };
  const { text, today, customCategories } = body as Partial<Record<keyof ExtractRequest, unknown>>;

  if (typeof text !== "string" || text.trim() === "") return { ok: false, message: "Please enter some text." };
  if (text.length > MAX_INPUT_LENGTH) {
    return { ok: false, message: `Text is too long (max ${MAX_INPUT_LENGTH.toLocaleString("en-US")} characters).` };
  }
  if (typeof today !== "string" || !isValidDate(today)) return { ok: false, message: "Invalid current date." };

  const categories: string[] = [...DEFAULT_CATEGORIES];
  if (customCategories !== undefined) {
    if (!Array.isArray(customCategories) || customCategories.length > MAX_CUSTOM_CATEGORIES) {
      return { ok: false, message: "Invalid categories." };
    }
    for (const c of customCategories) {
      if (typeof c !== "string") return { ok: false, message: "Invalid categories." };
      const name = cleanLine(c, LIMITS.categoryName);
      if (name && !categories.some((x) => x.toLowerCase() === name.toLowerCase())) categories.push(name);
    }
  }

  return { ok: true, value: { text: text.trim(), today, categories } };
}

// ---------- Response validation ----------

/**
 * Words and patterns that indicate the user mentioned a date or time.
 * Used as a safety net: if none appear, every AI-suggested deadline is dropped,
 * because the model must never invent one.
 */
const DATE_HINTS = [
  /\b(today|tonight|tonite|tomorrow|tmrw|tmr|eod|eow)\b/i,
  /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|thu|thur|thurs|fri)\b/i,
  /\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b/i,
  /\b(next|this|coming)\s+(week|weekend|month|morning|evening|afternoon|night)\b/i,
  /\b(weekend|morning|evening|afternoon|noon|midnight)\b/i,
  /\b(in|within)\s+\d+\s+(day|days|week|weeks|hour|hours)\b/i,
  /\b\d{1,2}(st|nd|rd|th)\b/i,
  /\b\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?\b/,
  /\b\d{4}-\d{2}-\d{2}\b/,
  /\b\d{1,2}(:\d{2})?\s*(am|pm)\b/i,
  /\b\d{1,2}:\d{2}\b/,
  /\bat\s+\d{1,2}\b/i,
  // Common Hindi/Hinglish time words, since many users write that way.
  /\b(aaj|kal|parso|subah|shaam|raat)\b/i,
];

export function mentionsDateOrTime(text: string): boolean {
  return DATE_HINTS.some((re) => re.test(text));
}

/**
 * Turns the model's raw JSON into safe ExtractedTask objects.
 * Drops malformed items, cleans text, fixes unknown categories, removes
 * duplicates and caps the count. Returns null if the shape is unusable.
 */
export function parseExtraction(
  raw: unknown,
  ctx: { categories: readonly string[]; text: string; today: string },
): ExtractedTask[] | null {
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as { tasks?: unknown }).tasks)) return null;

  // Chat date separators say when messages were sent, not that a deadline was mentioned.
  const allowDates = mentionsDateOrTime(ctx.text.replace(CHAT_DATE_LINE, ""));
  const seen = new Set<string>();
  const result: ExtractedTask[] = [];

  for (const item of (raw as { tasks: unknown[] }).tasks) {
    if (result.length >= MAX_EXTRACTED_TASKS) break;
    if (!item || typeof item !== "object") continue;
    const t = item as Record<string, unknown>;

    if (typeof t.title !== "string") continue;
    const title = cleanLine(t.title, TITLE_MAX).replace(/[.。]+$/, "");
    if (!title) continue;

    const key = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (seen.has(key)) continue;
    seen.add(key);

    const description =
      typeof t.description === "string" ? cleanMultiline(t.description, LIMITS.taskDescription) : null;

    const category =
      typeof t.category === "string"
        ? (ctx.categories.find((c) => c.toLowerCase() === t.category!.toString().trim().toLowerCase()) ?? "Personal")
        : "Personal";

    const priority = isPriority(t.priority) ? t.priority : "medium";

    let dueDate = allowDates && typeof t.due_date === "string" && isValidDate(t.due_date) ? t.due_date : null;
    // A deadline in the past is almost certainly a misread; drop it rather than show it as overdue.
    if (dueDate && dueDate < ctx.today) dueDate = null;
    const dueTime = dueDate && typeof t.due_time === "string" && isValidTime(t.due_time) ? t.due_time : null;

    result.push({
      title,
      description: description && description.toLowerCase() !== title.toLowerCase() ? description : null,
      category,
      priority,
      dueDate,
      dueTime,
    });
  }

  return result;
}
