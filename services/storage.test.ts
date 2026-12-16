import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  backupFileName,
  CORRUPT_KEY,
  createBackup,
  loadState,
  parseBackup,
  sanitizeState,
  saveState,
  STORAGE_KEY,
} from "./storage";
import type { TodoState } from "@/types/task";

const NOW = "2026-12-16T10:00:00.000Z";
const STAMP = "2026-12-01T09:00:00.000Z";

const validState: TodoState = {
  lists: [{ id: "l1", name: "College", color: "emerald", position: 0, createdAt: STAMP, updatedAt: STAMP }],
  tasks: [
    {
      id: "t1", listId: "l1", title: "Submit lab record", description: null, category: "Gym", priority: "high",
      dueDate: "2026-12-18", dueTime: "09:00", completed: false, position: 0, createdAt: STAMP, updatedAt: STAMP,
    },
  ],
  customCategories: ["Gym"],
  activeListId: "l1",
};

/** Minimal in-memory LocalStorage. */
function fakeStorage(options: { failWrites?: boolean } = {}) {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (options.failWrites) throw new DOMException("full", "QuotaExceededError");
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  };
}

describe("sanitizeState", () => {
  it("keeps valid data unchanged", () => {
    expect(sanitizeState(validState, NOW)).toEqual({ state: validState, repaired: 0 });
  });

  it("rejects things that aren't app data", () => {
    expect(sanitizeState(null, NOW)).toBeNull();
    expect(sanitizeState("hello", NOW)).toBeNull();
    expect(sanitizeState({ lists: [] }, NOW)).toBeNull();
    expect(sanitizeState([1, 2], NOW)).toBeNull();
  });

  it("repairs damaged items and skips unusable ones", () => {
    const damaged = {
      lists: [
        { id: "l1", name: "  ", color: "neon", position: "x" },
        { id: "l1", name: "Duplicate" },
        { name: "No id" },
        "junk",
      ],
      tasks: [
        { id: "t1", listId: "l1", title: "Good title", priority: "urgent", dueDate: "2026-02-30", dueTime: "25:00", completed: "yes" },
        { id: "t2", listId: "missing-list", title: "Orphan" },
        { id: "t3", listId: "l1", title: "   " },
        { id: "t1", listId: "l1", title: "Duplicate id" },
        { id: "t4", listId: "l1", title: "Lost category", category: "Career" },
      ],
      customCategories: ["Personal", "gym", "Gym", 42],
      activeListId: "gone",
    };
    const result = sanitizeState(damaged, NOW)!;
    expect(result.repaired).toBeGreaterThan(10);
    expect(result.state.lists).toEqual([
      { id: "l1", name: "Untitled list", color: "indigo", position: 0, createdAt: NOW, updatedAt: NOW },
    ]);
    expect(result.state.tasks.map((t) => t.id)).toEqual(["t1", "t4"]);
    expect(result.state.tasks[0]).toMatchObject({ priority: "medium", dueDate: null, dueTime: null, completed: false, category: "Personal" });
    // A category used by a task but missing from the list is kept and re-added.
    expect(result.state.tasks[1].category).toBe("Career");
    expect(result.state.customCategories).toEqual(["gym", "Career"]);
    expect(result.state.activeListId).toBe("l1");
  });

  it("matches category names case-insensitively", () => {
    const state = { ...validState, tasks: [{ ...validState.tasks[0], category: "study" }] };
    expect(sanitizeState(state, NOW)!.state.tasks[0].category).toBe("Study");
  });
});

describe("LocalStorage", () => {
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    storage = fakeStorage();
    vi.stubGlobal("window", { localStorage: storage });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("saves and loads the same state", () => {
    expect(loadState(NOW)).toEqual({ status: "empty" });
    expect(saveState(validState, NOW)).not.toBeNull();
    expect(loadState(NOW)).toEqual({ status: "loaded", state: validState, repaired: 0 });
  });

  it("keeps a copy of unreadable data instead of losing it", () => {
    storage.data.set(STORAGE_KEY, "{not json");
    expect(loadState(NOW)).toEqual({ status: "unreadable" });
    expect(storage.data.get(CORRUPT_KEY)).toBe("{not json");
  });

  it("reports when storage is blocked or full", () => {
    vi.stubGlobal("window", { localStorage: fakeStorage({ failWrites: true }) });
    expect(loadState(NOW)).toEqual({ status: "unavailable" });
    expect(saveState(validState, NOW)).toBeNull();
  });
});

describe("backups", () => {
  it("round-trips through a backup file", () => {
    const result = parseBackup(createBackup(validState, NOW), NOW);
    expect(result).toEqual({ ok: true, state: validState, repaired: 0, exportedAt: NOW });
  });

  it("accepts a bare state object", () => {
    expect(parseBackup(JSON.stringify(validState), NOW)).toMatchObject({ ok: true, exportedAt: null });
  });

  it("explains why a file can't be imported", () => {
    const error = (text: string) => {
      const r = parseBackup(text, NOW);
      return r.ok ? null : r.error;
    };
    expect(error("not json")).toContain("isn't valid JSON");
    expect(error(JSON.stringify({ app: "other", data: validState }))).toContain("different app");
    expect(error(JSON.stringify({ app: "checkpoint", version: 99, data: validState }))).toContain("newer version");
    expect(error(JSON.stringify({ hello: "world" }))).toContain("doesn't contain");
  });

  it("names files by date", () => {
    expect(backupFileName("2026-12-16")).toBe("checkpoint-backup-2026-12-16.json");
  });
});
