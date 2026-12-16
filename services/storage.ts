import { DEFAULT_CATEGORIES, LIST_COLORS } from "@/lib/constants";
import type { ListColor, Task, TaskList, TodoState } from "@/types/task";
import { cleanLine, cleanMultiline, isPriority, isValidDate, isValidTime, LIMITS } from "@/utils/validation";

/**
 * Saving to LocalStorage and JSON backups. Everything read back (from storage
 * or an imported file) goes through `sanitizeState`, so damaged or hand-edited
 * data can never crash the app: bad items are repaired or skipped.
 */

export const STORAGE_KEY = "checkpoint:data";
/** Where unreadable saved data is copied before starting fresh, so nothing is silently lost. */
export const CORRUPT_KEY = "checkpoint:data:unreadable";
const APP_ID = "checkpoint";
const FORMAT_VERSION = 1;

/** Guards against absurd files (e.g. the wrong JSON picked by mistake). */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const MAX_LISTS = 500;
const MAX_TASKS = 20_000;
const MAX_CUSTOM_CATEGORIES = 50;

interface SavedEnvelope {
  app: typeof APP_ID;
  version: number;
  savedAt: string;
  data: TodoState;
}

export interface SanitizeResult {
  state: TodoState;
  /** Number of items that were dropped or fixed. */
  repaired: number;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === "string" ? v : null);
const finite = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const isIsoTimestamp = (v: unknown): v is string => typeof v === "string" && v.length <= 40 && !Number.isNaN(Date.parse(v));

/** Turns anything that claims to be app data into a valid TodoState. Returns null if it isn't app data at all. */
export function sanitizeState(input: unknown, fallbackStamp: string): SanitizeResult | null {
  if (!isObject(input) || !Array.isArray(input.lists) || !Array.isArray(input.tasks)) return null;
  let repaired = 0;
  const stamp = (v: unknown) => (isIsoTimestamp(v) ? v : (repaired++, fallbackStamp));

  // Lists
  const lists: TaskList[] = [];
  const listIds = new Set<string>();
  for (const raw of input.lists.slice(0, MAX_LISTS)) {
    const id = isObject(raw) ? str(raw.id)?.trim() : null;
    if (!isObject(raw) || !id || id.length > 100 || listIds.has(id)) {
      repaired++;
      continue;
    }
    let name = cleanLine(str(raw.name) ?? "", LIMITS.listName);
    if (!name) {
      name = "Untitled list";
      repaired++;
    }
    let color = str(raw.color) as ListColor | null;
    if (!color || !(color in LIST_COLORS)) {
      color = "indigo";
      repaired++;
    }
    listIds.add(id);
    lists.push({
      id,
      name,
      color,
      position: finite(raw.position) ?? (repaired++, lists.length),
      createdAt: stamp(raw.createdAt),
      updatedAt: stamp(raw.updatedAt),
    });
  }
  repaired += Math.max(0, input.lists.length - MAX_LISTS);

  // Categories
  const defaults = new Set(DEFAULT_CATEGORIES.map((c) => c.toLowerCase()));
  const customCategories: string[] = [];
  const seenCategories = new Set(defaults);
  const addCategory = (name: string) => {
    const key = name.toLowerCase();
    if (seenCategories.has(key) || customCategories.length >= MAX_CUSTOM_CATEGORIES) return false;
    seenCategories.add(key);
    customCategories.push(name);
    return true;
  };
  for (const raw of Array.isArray(input.customCategories) ? input.customCategories : []) {
    const name = cleanLine(str(raw) ?? "", LIMITS.categoryName);
    if (!name || !addCategory(name)) repaired++;
  }
  const canonicalCategory = (name: string) =>
    DEFAULT_CATEGORIES.find((c) => c.toLowerCase() === name.toLowerCase()) ??
    customCategories.find((c) => c.toLowerCase() === name.toLowerCase());

  // Tasks
  const tasks: Task[] = [];
  const taskIds = new Set<string>();
  for (const raw of input.tasks.slice(0, MAX_TASKS)) {
    const id = isObject(raw) ? str(raw.id)?.trim() : null;
    const listId = isObject(raw) ? str(raw.listId) : null;
    const title = isObject(raw) ? cleanLine(str(raw.title) ?? "", LIMITS.taskTitle) : "";
    // A task without an id, a title or an existing list can't be shown anywhere.
    if (!isObject(raw) || !id || id.length > 100 || taskIds.has(id) || !listId || !listIds.has(listId) || !title) {
      repaired++;
      continue;
    }
    let category = canonicalCategory(cleanLine(str(raw.category) ?? "", LIMITS.categoryName));
    if (!category) {
      // Keep a custom category the list of categories lost; otherwise fall back.
      const name = cleanLine(str(raw.category) ?? "", LIMITS.categoryName);
      category = name && addCategory(name) ? name : "Personal";
      repaired++;
    }
    let dueDate = str(raw.dueDate);
    if (dueDate !== null && !isValidDate(dueDate)) {
      dueDate = null;
      repaired++;
    }
    let dueTime = str(raw.dueTime);
    if (dueTime !== null && (!dueDate || !isValidTime(dueTime))) {
      dueTime = null;
      repaired++;
    }
    const description = str(raw.description);

    taskIds.add(id);
    tasks.push({
      id,
      listId,
      title,
      description: description === null ? null : cleanMultiline(description, LIMITS.taskDescription),
      category,
      priority: isPriority(raw.priority) ? raw.priority : (repaired++, "medium"),
      dueDate,
      dueTime,
      completed: typeof raw.completed === "boolean" ? raw.completed : (repaired++, false),
      position: finite(raw.position) ?? (repaired++, tasks.length),
      createdAt: stamp(raw.createdAt),
      updatedAt: stamp(raw.updatedAt),
    });
  }
  repaired += Math.max(0, input.tasks.length - MAX_TASKS);

  const active = str(input.activeListId);
  const activeListId = active && listIds.has(active) ? active : ([...lists].sort((a, b) => a.position - b.position)[0]?.id ?? null);

  return { state: { lists, tasks, customCategories, activeListId }, repaired };
}

/** Accepts the saved/backup envelope, or a bare state object (hand-made backups). */
function unwrap(parsed: unknown): unknown {
  if (isObject(parsed) && parsed.app === APP_ID && "data" in parsed) return parsed.data;
  return parsed;
}

function envelope(state: TodoState, savedAt: string): SavedEnvelope {
  return { app: APP_ID, version: FORMAT_VERSION, savedAt, data: state };
}

// ---------------------------------------------------------------------------
// LocalStorage

export type LoadResult =
  | { status: "empty" }
  | { status: "loaded"; state: TodoState; repaired: number }
  /** Saved data existed but couldn't be read; a copy was kept under CORRUPT_KEY. */
  | { status: "unreadable" }
  /** LocalStorage is blocked (e.g. some private modes or strict settings). */
  | { status: "unavailable" };

function getStorage(): Storage | null {
  try {
    const storage = window.localStorage;
    // Accessing it can throw, and Safari's old private mode threw on write.
    const probe = "checkpoint:probe";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export function loadState(now: string): LoadResult {
  const storage = getStorage();
  if (!storage) return { status: "unavailable" };
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return { status: "empty" };
  return parseStored(raw, now, storage);
}

/** Parses a raw stored value (also used for changes made in another tab). */
export function parseStored(raw: string, now: string, storage: Storage | null = getStorage()): LoadResult {
  let result: SanitizeResult | null = null;
  try {
    result = sanitizeState(unwrap(JSON.parse(raw)), now);
  } catch {
    result = null;
  }
  if (result) return { status: "loaded", state: result.state, repaired: result.repaired };
  try {
    storage?.setItem(CORRUPT_KEY, raw);
  } catch {
    // Storage full: nothing more we can do; the app still starts.
  }
  return { status: "unreadable" };
}

/** Returns the saved string, or null if saving failed (storage full or blocked). */
export function saveState(state: TodoState, now: string): string | null {
  try {
    const raw = JSON.stringify(envelope(state, now));
    window.localStorage.setItem(STORAGE_KEY, raw);
    return raw;
  } catch {
    return null;
  }
}

export function clearSavedState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore: nothing saved or storage blocked.
  }
}

// ---------------------------------------------------------------------------
// JSON backup files

export function createBackup(state: TodoState, now: string): string {
  return JSON.stringify(envelope(state, now), null, 2);
}

/** File name like "checkpoint-backup-2026-12-16.json" for a local YYYY-MM-DD date. */
export function backupFileName(localDate: string): string {
  return `checkpoint-backup-${localDate}.json`;
}

export type BackupParseResult =
  | { ok: true; state: TodoState; repaired: number; exportedAt: string | null }
  | { ok: false; error: string };

export function parseBackup(text: string, now: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file isn't valid JSON. Choose a backup exported from Checkpoint." };
  }
  if (isObject(parsed) && "app" in parsed && parsed.app !== APP_ID) {
    return { ok: false, error: "That file is from a different app. Choose a backup exported from Checkpoint." };
  }
  if (isObject(parsed) && parsed.app === APP_ID && typeof parsed.version === "number" && parsed.version > FORMAT_VERSION) {
    return { ok: false, error: "That backup was made by a newer version of Checkpoint. Refresh the page and try again." };
  }
  const result = sanitizeState(unwrap(parsed), now);
  if (!result) {
    return { ok: false, error: "That file doesn't contain Checkpoint lists. Choose a backup exported from Checkpoint." };
  }
  const exportedAt = isObject(parsed) && isIsoTimestamp(parsed.savedAt) ? parsed.savedAt : null;
  return { ok: true, state: result.state, repaired: result.repaired, exportedAt };
}
