import { describe, expect, it } from "vitest";
import type { Task, TaskFields, TodoState } from "@/types/task";
import { todoReducer } from "./todoReducer";

const NOW = "2026-12-16T10:00:00.000Z";

function makeState(): TodoState {
  const list = (id: string, position: number) => ({
    id, name: id, color: "indigo" as const, position, createdAt: NOW, updatedAt: NOW,
  });
  const task = (id: string, listId: string, position: number, completed = false): Task => ({
    id, listId, title: id, description: null, category: "Personal", priority: "medium",
    dueDate: null, dueTime: null, completed, position, createdAt: NOW, updatedAt: NOW,
  });
  return {
    lists: [list("a", 0), list("b", 1)],
    tasks: [task("a1", "a", 0), task("a2", "a", 1), task("a3", "a", 2), task("a4", "a", 3, true), task("b1", "b", 0)],
    customCategories: ["Gym"],
    activeListId: "a",
  };
}

const order = (s: TodoState, listId: string) =>
  s.tasks.filter((t) => t.listId === listId).sort((x, y) => x.position - y.position).map((t) => t.id);

const fields = (overrides: Partial<TaskFields> = {}): TaskFields => ({
  listId: "a", title: "New task", description: null, category: "Study", priority: "high",
  dueDate: null, dueTime: null, ...overrides,
});

describe("tasks", () => {
  it("adds a task at the end of its list with cleaned text", () => {
    const s = todoReducer(makeState(), { type: "task/add", id: "n", now: NOW, fields: fields({ title: "  Buy   milk " }) });
    const t = s.tasks.find((x) => x.id === "n")!;
    expect(t.title).toBe("Buy milk");
    expect(t.position).toBe(4);
    expect(t.completed).toBe(false);
  });

  it("adds many tasks in order, skipping invalid ones", () => {
    const { listId: _ignored, ...base } = fields();
    void _ignored;
    const s = todoReducer(makeState(), {
      type: "task/addMany",
      listId: "b",
      now: NOW,
      items: [
        { id: "m1", fields: { ...base, title: "First" } },
        { id: "m2", fields: { ...base, title: "  " } },
        { id: "m3", fields: { ...base, title: "Second", dueDate: "2026-12-20", dueTime: "09:00" } },
      ],
    });
    expect(order(s, "b")).toEqual(["b1", "m1", "m3"]);
    expect(s.tasks.find((t) => t.id === "m3")).toMatchObject({ dueDate: "2026-12-20", dueTime: "09:00" });
  });

  it("ignores a task with an empty title or unknown list", () => {
    const s = makeState();
    expect(todoReducer(s, { type: "task/add", id: "n", now: NOW, fields: fields({ title: "   " }) })).toBe(s);
    expect(todoReducer(s, { type: "task/add", id: "n", now: NOW, fields: fields({ listId: "zzz" }) })).toBe(s);
  });

  it("drops invalid dates, and the time when there is no date", () => {
    let s = todoReducer(makeState(), {
      type: "task/add", id: "n", now: NOW, fields: fields({ dueDate: "2026-02-30", dueTime: "18:00" }),
    });
    let t = s.tasks.find((x) => x.id === "n")!;
    expect(t.dueDate).toBeNull();
    expect(t.dueTime).toBeNull();

    s = todoReducer(s, { type: "task/update", id: "n", now: NOW, fields: { dueDate: "2026-12-18", dueTime: "18:00" } });
    t = s.tasks.find((x) => x.id === "n")!;
    expect([t.dueDate, t.dueTime]).toEqual(["2026-12-18", "18:00"]);

    s = todoReducer(s, { type: "task/update", id: "n", now: NOW, fields: { dueDate: null } });
    t = s.tasks.find((x) => x.id === "n")!;
    expect([t.dueDate, t.dueTime]).toEqual([null, null]);
  });

  it("falls back to Personal for an unknown category", () => {
    const s = todoReducer(makeState(), { type: "task/add", id: "n", now: NOW, fields: fields({ category: "Nope" }) });
    expect(s.tasks.find((x) => x.id === "n")!.category).toBe("Personal");
  });

  it("moves a task to the end of another list", () => {
    const s = todoReducer(makeState(), { type: "task/update", id: "a1", now: NOW, fields: { listId: "b" } });
    expect(order(s, "b")).toEqual(["b1", "a1"]);
  });

  it("toggles and deletes", () => {
    let s = todoReducer(makeState(), { type: "task/toggle", id: "a1", now: NOW });
    expect(s.tasks.find((t) => t.id === "a1")!.completed).toBe(true);
    s = todoReducer(s, { type: "task/delete", id: "a1" });
    expect(s.tasks.some((t) => t.id === "a1")).toBe(false);
  });

  it("restores a deleted task in its old place, unless its list is gone", () => {
    const original = makeState();
    const a2 = original.tasks.find((t) => t.id === "a2")!;
    let s = todoReducer(original, { type: "task/delete", id: "a2" });
    s = todoReducer(s, { type: "task/restore", task: a2 });
    expect(order(s, "a")).toEqual(["a1", "a2", "a3", "a4"]);

    s = todoReducer(original, { type: "task/delete", id: "a2" });
    s = todoReducer(s, { type: "list/delete", id: "a" });
    const before = s;
    expect(todoReducer(s, { type: "task/restore", task: a2 })).toBe(before);
  });

  it("moves up and down within the same done/not-done group only", () => {
    let s = todoReducer(makeState(), { type: "task/move", id: "a2", direction: "up" });
    expect(order(s, "a")).toEqual(["a2", "a1", "a3", "a4"]);
    // a3 is the last pending task; the completed a4 is not a neighbour.
    const before = s;
    s = todoReducer(s, { type: "task/move", id: "a3", direction: "down" });
    expect(s).toBe(before);
  });

  it("reorders by drag-and-drop, before or after a target", () => {
    let s = todoReducer(makeState(), { type: "task/reorder", id: "a3", targetId: "a1", placement: "before" });
    expect(order(s, "a")).toEqual(["a3", "a1", "a2", "a4"]);
    s = todoReducer(s, { type: "task/reorder", id: "a3", targetId: "a2", placement: "after" });
    expect(order(s, "a")).toEqual(["a1", "a2", "a3", "a4"]);
  });

  it("refuses to reorder across lists or into the completed group", () => {
    const s = makeState();
    expect(todoReducer(s, { type: "task/reorder", id: "a1", targetId: "b1", placement: "before" })).toBe(s);
    expect(todoReducer(s, { type: "task/reorder", id: "a1", targetId: "a4", placement: "before" })).toBe(s);
  });

  it("clears completed tasks in one list only", () => {
    let s = todoReducer(makeState(), { type: "task/toggle", id: "b1", now: NOW });
    s = todoReducer(s, { type: "task/clearCompleted", listId: "a" });
    expect(order(s, "a")).toEqual(["a1", "a2", "a3"]);
    expect(order(s, "b")).toEqual(["b1"]);
  });
});

describe("lists", () => {
  it("adds a list and makes it active", () => {
    const s = todoReducer(makeState(), { type: "list/add", id: "c", now: NOW, fields: { name: " College ", color: "rose" } });
    expect(s.lists.at(-1)).toMatchObject({ id: "c", name: "College", color: "rose", position: 2 });
    expect(s.activeListId).toBe("c");
  });

  it("renames, but refuses an empty name", () => {
    let s = todoReducer(makeState(), { type: "list/update", id: "a", now: NOW, fields: { name: "Home" } });
    expect(s.lists[0].name).toBe("Home");
    const before = s;
    s = todoReducer(s, { type: "list/update", id: "a", now: NOW, fields: { name: "  " } });
    expect(s).toBe(before);
  });

  it("deletes a list with its tasks and picks a new active list", () => {
    const s = todoReducer(makeState(), { type: "list/delete", id: "a" });
    expect(s.lists.map((l) => l.id)).toEqual(["b"]);
    expect(s.tasks.map((t) => t.id)).toEqual(["b1"]);
    expect(s.activeListId).toBe("b");
  });

  it("has no active list after deleting the last one", () => {
    let s = todoReducer(makeState(), { type: "list/delete", id: "a" });
    s = todoReducer(s, { type: "list/delete", id: "b" });
    expect(s.activeListId).toBeNull();
    expect(s.tasks).toEqual([]);
  });
});

describe("categories", () => {
  it("adds a custom category but not a duplicate (any case)", () => {
    let s = todoReducer(makeState(), { type: "category/add", name: " Travel " });
    expect(s.customCategories).toEqual(["Gym", "Travel"]);
    const before = s;
    s = todoReducer(s, { type: "category/add", name: "study" });
    s = todoReducer(s, { type: "category/add", name: "gym" });
    expect(s).toBe(before);
  });

  it("deletes a custom category and moves its tasks to Personal", () => {
    let s = todoReducer(makeState(), { type: "task/update", id: "a1", now: NOW, fields: { category: "Gym" } });
    expect(s.tasks.find((t) => t.id === "a1")!.category).toBe("Gym");
    s = todoReducer(s, { type: "category/delete", name: "Gym" });
    expect(s.customCategories).toEqual([]);
    expect(s.tasks.find((t) => t.id === "a1")!.category).toBe("Personal");
  });

  it("cannot delete a built-in category", () => {
    const s = makeState();
    expect(todoReducer(s, { type: "category/delete", name: "Study" })).toBe(s);
  });
});
