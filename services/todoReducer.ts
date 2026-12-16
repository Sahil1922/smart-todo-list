import { DEFAULT_CATEGORIES, LIST_COLORS } from "@/lib/constants";
import type { ListFields, Task, TaskFields, TodoState } from "@/types/task";
import { cleanLine, cleanMultiline, isPriority, isValidDate, isValidTime, LIMITS } from "@/utils/validation";

/**
 * All task and list changes go through this reducer. It is pure: ids and
 * timestamps are passed in with each action, so it is easy to test and the
 * same logic runs whether the state came from LocalStorage or a backup.
 * Invalid input (empty title, bad date, unknown id…) is ignored rather than
 * throwing, so a bad action can never corrupt the state.
 */
export type TodoAction =
  | { type: "list/add"; id: string; now: string; fields: ListFields }
  | { type: "list/update"; id: string; now: string; fields: Partial<ListFields> }
  | { type: "list/delete"; id: string }
  | { type: "list/setActive"; id: string }
  | { type: "task/add"; id: string; now: string; fields: TaskFields }
  /** Adds several tasks to one list, in order (used for AI-extracted tasks). */
  | { type: "task/addMany"; listId: string; now: string; items: { id: string; fields: Omit<TaskFields, "listId"> }[] }
  | { type: "task/update"; id: string; now: string; fields: Partial<TaskFields> }
  | { type: "task/toggle"; id: string; now: string }
  | { type: "task/delete"; id: string }
  /** Puts a just-deleted task back (Undo). */
  | { type: "task/restore"; task: Task }
  | { type: "task/move"; id: string; direction: "up" | "down" }
  | { type: "task/reorder"; id: string; targetId: string; placement: "before" | "after" }
  | { type: "task/clearCompleted"; listId: string }
  | { type: "category/add"; name: string }
  | { type: "category/delete"; name: string }
  /** Replaces everything (loading saved data, importing a backup, undo). The state must already be sanitized. */
  | { type: "state/replace"; state: TodoState };

/** Category that tasks fall back to when their custom category is deleted. */
export const FALLBACK_CATEGORY = "Personal";

export function todoReducer(state: TodoState, action: TodoAction): TodoState {
  switch (action.type) {
    case "list/add": {
      const name = cleanLine(action.fields.name, LIMITS.listName);
      if (!name || state.lists.some((l) => l.id === action.id)) return state;
      const color = action.fields.color in LIST_COLORS ? action.fields.color : "indigo";
      const position = nextPosition(state.lists);
      return {
        ...state,
        lists: [...state.lists, { id: action.id, name, color, position, createdAt: action.now, updatedAt: action.now }],
        activeListId: action.id,
      };
    }

    case "list/update": {
      const changes: Partial<ListFields> = {};
      if (action.fields.name !== undefined) {
        const name = cleanLine(action.fields.name, LIMITS.listName);
        if (!name) return state;
        changes.name = name;
      }
      if (action.fields.color !== undefined && action.fields.color in LIST_COLORS) {
        changes.color = action.fields.color;
      }
      return {
        ...state,
        lists: state.lists.map((l) => (l.id === action.id ? { ...l, ...changes, updatedAt: action.now } : l)),
      };
    }

    case "list/delete": {
      if (!state.lists.some((l) => l.id === action.id)) return state;
      const lists = state.lists.filter((l) => l.id !== action.id);
      const activeListId =
        state.activeListId === action.id ? (sortByPosition(lists)[0]?.id ?? null) : state.activeListId;
      return {
        ...state,
        lists,
        tasks: state.tasks.filter((t) => t.listId !== action.id),
        activeListId,
      };
    }

    case "list/setActive":
      if (!state.lists.some((l) => l.id === action.id)) return state;
      return { ...state, activeListId: action.id };

    case "task/add": {
      if (state.tasks.some((t) => t.id === action.id)) return state;
      const fields = sanitizeTaskFields(state, action.fields);
      if (!fields?.title || !fields.listId) return state;
      const task: Task = {
        id: action.id,
        listId: fields.listId,
        title: fields.title,
        description: fields.description ?? null,
        category: fields.category ?? FALLBACK_CATEGORY,
        priority: fields.priority ?? "medium",
        dueDate: fields.dueDate ?? null,
        dueTime: fields.dueDate ? (fields.dueTime ?? null) : null,
        completed: false,
        position: nextPosition(state.tasks.filter((t) => t.listId === fields.listId)),
        createdAt: action.now,
        updatedAt: action.now,
      };
      return { ...state, tasks: [...state.tasks, task] };
    }

    case "task/addMany":
      // Reuse the single-add rules (validation, positions) for each item.
      return action.items.reduce(
        (next, item) =>
          todoReducer(next, {
            type: "task/add",
            id: item.id,
            now: action.now,
            fields: { ...item.fields, listId: action.listId },
          }),
        state,
      );

    case "task/update": {
      const existing = state.tasks.find((t) => t.id === action.id);
      if (!existing) return state;
      const fields = sanitizeTaskFields(state, action.fields);
      if (!fields) return state;
      const updated: Task = { ...existing, ...fields, updatedAt: action.now };
      if (!updated.dueDate) updated.dueTime = null;
      // Moving to another list puts the task at the end of that list.
      if (fields.listId && fields.listId !== existing.listId) {
        updated.position = nextPosition(state.tasks.filter((t) => t.listId === fields.listId));
      }
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? updated : t)) };
    }

    case "task/toggle":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.id ? { ...t, completed: !t.completed, updatedAt: action.now } : t,
        ),
      };

    case "task/delete":
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };

    case "task/restore": {
      const { task } = action;
      if (state.tasks.some((t) => t.id === task.id)) return state;
      if (!state.lists.some((l) => l.id === task.listId)) return state;
      return { ...state, tasks: [...state.tasks, task] };
    }

    case "task/move": {
      const task = state.tasks.find((t) => t.id === action.id);
      if (!task) return state;
      const group = sortByPosition(
        state.tasks.filter((t) => t.listId === task.listId && t.completed === task.completed),
      );
      const index = group.findIndex((t) => t.id === task.id);
      const neighbour = group[action.direction === "up" ? index - 1 : index + 1];
      if (!neighbour) return state;
      return {
        ...state,
        tasks: reorder(state.tasks, task.id, neighbour.id, action.direction === "up" ? "before" : "after"),
      };
    }

    case "task/reorder": {
      const task = state.tasks.find((t) => t.id === action.id);
      const target = state.tasks.find((t) => t.id === action.targetId);
      // Only reorder within the same list and the same done/not-done group.
      if (!task || !target || task.id === target.id) return state;
      if (task.listId !== target.listId || task.completed !== target.completed) return state;
      return { ...state, tasks: reorder(state.tasks, task.id, target.id, action.placement) };
    }

    case "task/clearCompleted":
      return { ...state, tasks: state.tasks.filter((t) => !(t.listId === action.listId && t.completed)) };

    case "category/add": {
      const name = cleanLine(action.name, LIMITS.categoryName);
      if (!name) return state;
      const all = [...DEFAULT_CATEGORIES, ...state.customCategories].map((c) => c.toLowerCase());
      if (all.includes(name.toLowerCase())) return state;
      return { ...state, customCategories: [...state.customCategories, name] };
    }

    case "category/delete": {
      if (!state.customCategories.includes(action.name)) return state;
      return {
        ...state,
        customCategories: state.customCategories.filter((c) => c !== action.name),
        tasks: state.tasks.map((t) => (t.category === action.name ? { ...t, category: FALLBACK_CATEGORY } : t)),
      };
    }

    case "state/replace":
      return action.state;

    default:
      return state;
  }
}

/** Every category a task can use: defaults first, then custom ones. */
export function allCategories(state: Pick<TodoState, "customCategories">): string[] {
  return [...DEFAULT_CATEGORIES, ...state.customCategories];
}

function sanitizeTaskFields(state: TodoState, fields: Partial<TaskFields>): Partial<TaskFields> | null {
  const out: Partial<TaskFields> = {};

  if (fields.title !== undefined) {
    const title = cleanLine(fields.title, LIMITS.taskTitle);
    if (!title) return null;
    out.title = title;
  }
  if (fields.description !== undefined) {
    out.description = fields.description === null ? null : cleanMultiline(fields.description, LIMITS.taskDescription);
  }
  if (fields.listId !== undefined) {
    if (!state.lists.some((l) => l.id === fields.listId)) return null;
    out.listId = fields.listId;
  }
  if (fields.category !== undefined) {
    out.category = allCategories(state).includes(fields.category) ? fields.category : FALLBACK_CATEGORY;
  }
  if (fields.priority !== undefined && isPriority(fields.priority)) {
    out.priority = fields.priority;
  }
  if (fields.dueDate !== undefined) {
    out.dueDate = fields.dueDate && isValidDate(fields.dueDate) ? fields.dueDate : null;
  }
  if (fields.dueTime !== undefined) {
    out.dueTime = fields.dueTime && isValidTime(fields.dueTime) ? fields.dueTime : null;
  }
  return out;
}

function sortByPosition<T extends { position: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.position - b.position);
}

function nextPosition(items: readonly { position: number }[]): number {
  return items.reduce((max, item) => Math.max(max, item.position), -1) + 1;
}

/** Moves `id` next to `targetId` and renumbers positions in that list as 0, 1, 2… */
function reorder(tasks: Task[], id: string, targetId: string, placement: "before" | "after"): Task[] {
  const moving = tasks.find((t) => t.id === id);
  if (!moving) return tasks;
  const others = sortByPosition(tasks.filter((t) => t.listId === moving.listId && t.id !== id));
  let index = others.findIndex((t) => t.id === targetId);
  if (index === -1) return tasks;
  if (placement === "after") index += 1;
  others.splice(index, 0, moving);
  const positions = new Map(others.map((t, i) => [t.id, i]));
  return tasks.map((t) => {
    const position = positions.get(t.id);
    return position === undefined || position === t.position ? t : { ...t, position };
  });
}
