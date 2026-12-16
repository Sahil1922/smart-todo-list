import type { DefaultCategory, ListColor, Priority } from "@/types/task";

export const APP_NAME = "Checkpoint";
export const APP_TAGLINE = "Turn messy thoughts into clear checklists.";

export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  "Personal",
  "Study",
  "Work",
  "Shopping",
  "Projects",
];

export const PRIORITIES: readonly Priority[] = ["high", "medium", "low"];

export const PRIORITY_META: Record<
  Priority,
  { label: string; className: string; dotClassName: string }
> = {
  high: {
    label: "High",
    className: "bg-rose-50 text-rose-700 ring-rose-600/15",
    dotClassName: "bg-rose-500",
  },
  medium: {
    label: "Medium",
    className: "bg-amber-50 text-amber-700 ring-amber-600/15",
    dotClassName: "bg-amber-500",
  },
  low: {
    label: "Low",
    className: "bg-zinc-100 text-zinc-600 ring-zinc-500/15",
    dotClassName: "bg-zinc-400",
  },
};

/** Full class names so Tailwind can see them at build time. */
export const LIST_COLORS: Record<ListColor, { dot: string; soft: string; bar: string }> = {
  indigo: { dot: "bg-indigo-500", soft: "bg-indigo-50 text-indigo-700", bar: "bg-indigo-500" },
  emerald: { dot: "bg-emerald-500", soft: "bg-emerald-50 text-emerald-700", bar: "bg-emerald-500" },
  amber: { dot: "bg-amber-500", soft: "bg-amber-50 text-amber-700", bar: "bg-amber-500" },
  rose: { dot: "bg-rose-500", soft: "bg-rose-50 text-rose-700", bar: "bg-rose-500" },
  sky: { dot: "bg-sky-500", soft: "bg-sky-50 text-sky-700", bar: "bg-sky-500" },
  violet: { dot: "bg-violet-500", soft: "bg-violet-50 text-violet-700", bar: "bg-violet-500" },
};

/** Maximum characters accepted by the task input. Enforced again server-side in Phase 3. */
export const MAX_INPUT_LENGTH = 5000;
