import type { Priority } from "./task";

/** A task suggested by the AI, before the user reviews and saves it. */
export interface ExtractedTask {
  title: string;
  description: string | null;
  category: string;
  priority: Priority;
  /** YYYY-MM-DD, only when the text clearly mentions a deadline. */
  dueDate: string | null;
  /** HH:MM (24h), only when the text clearly mentions a time. */
  dueTime: string | null;
}

/** Body of POST /api/extract-tasks. */
export interface ExtractRequest {
  text: string;
  /** The user's local date (YYYY-MM-DD), used to resolve "tomorrow", "by Friday"… */
  today: string;
  /** The user's custom categories, so the AI can use them. */
  customCategories?: string[];
}

export type ExtractErrorCode =
  | "invalid_request"
  | "not_configured"
  | "rate_limited"
  | "timeout"
  | "upstream_error"
  | "invalid_response";

export type ExtractResponse =
  | { ok: true; tasks: ExtractedTask[] }
  | { ok: false; error: { code: ExtractErrorCode; message: string } };
