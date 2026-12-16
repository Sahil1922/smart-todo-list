"use client";

import { createContext, useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { createStarterState } from "@/lib/starter-data";
import { loadState, parseStored, saveState, STORAGE_KEY } from "@/services/storage";
import { todoReducer, type TodoAction } from "@/services/todoReducer";
import type { ListFields, Task, TaskFields, TodoState } from "@/types/task";
import { createId } from "@/utils/id";

export interface TodoActions {
  /** Returns the new list's id. */
  addList: (fields: ListFields) => string;
  updateList: (id: string, fields: Partial<ListFields>) => void;
  deleteList: (id: string) => void;
  setActiveList: (id: string) => void;
  addTask: (fields: TaskFields) => void;
  addTasks: (listId: string, tasks: Omit<TaskFields, "listId">[]) => void;
  updateTask: (id: string, fields: Partial<TaskFields>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  restoreTask: (task: Task) => void;
  moveTask: (id: string, direction: "up" | "down") => void;
  reorderTask: (id: string, targetId: string, placement: "before" | "after") => void;
  clearCompleted: (listId: string) => void;
  addCategory: (name: string) => void;
  deleteCategory: (name: string) => void;
  /** Replaces all data (backup import, reset, undo). Pass sanitized state only. */
  replaceAll: (state: TodoState) => void;
  /** Starts over with the "Getting started" list. */
  resetAll: () => void;
}

/** Problems with saved data, shown as a banner. */
export type StorageIssue =
  /** Some saved items were damaged and were fixed or skipped. */
  | "repaired"
  /** Saved data couldn't be read at all; a copy was kept. */
  | "unreadable"
  /** The browser blocks LocalStorage, so nothing will be kept. */
  | "unavailable"
  /** A save failed, probably because storage is full. */
  | "save-failed";

export interface TodoContextValue {
  state: TodoState;
  actions: TodoActions;
  /** False until saved data has been loaded in the browser. */
  ready: boolean;
  storageIssue: StorageIssue | null;
  dismissStorageIssue: () => void;
}

export const TodoContext = createContext<TodoContextValue | null>(null);

/** Rendered on the server and before loading: nothing is known about saved data yet. */
const EMPTY_STATE: TodoState = { lists: [], tasks: [], customCategories: [], activeListId: null };
/** Wait this long after the last change before saving, so typing doesn't write on every key. */
const SAVE_DELAY_MS = 300;

const now = () => new Date().toISOString();

interface ProviderState {
  data: TodoState;
  ready: boolean;
  issue: StorageIssue | null;
}

type ProviderAction =
  | TodoAction
  | { type: "storage/loaded"; state: TodoState; issue: StorageIssue | null }
  /** Sets the banner; with `onlyIf`, only replaces that specific issue. */
  | { type: "storage/issue"; issue: StorageIssue | null; onlyIf?: StorageIssue };

function providerReducer(current: ProviderState, action: ProviderAction): ProviderState {
  switch (action.type) {
    case "storage/loaded":
      return { data: action.state, ready: true, issue: action.issue };
    case "storage/issue":
      if ((action.onlyIf && current.issue !== action.onlyIf) || current.issue === action.issue) return current;
      return { ...current, issue: action.issue };
    default: {
      const data = todoReducer(current.data, action);
      return data === current.data ? current : { ...current, data };
    }
  }
}

export function TodoProvider({ children }: { children: ReactNode }) {
  const [{ data: state, ready, issue: storageIssue }, dispatch] = useReducer(providerReducer, {
    data: EMPTY_STATE,
    ready: false,
    issue: null,
  });

  const stateRef = useRef(state);
  /** The state last written to (or read from) storage: no need to save it again. */
  const savedRef = useRef<TodoState | null>(null);
  const canSaveRef = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  });

  /** Writes the current state now, if it changed since the last save. */
  const flush = useCallback(() => {
    const current = stateRef.current;
    if (!canSaveRef.current || current === savedRef.current) return;
    if (saveState(current, now()) === null) {
      dispatch({ type: "storage/issue", issue: "save-failed" });
    } else {
      savedRef.current = current;
      dispatch({ type: "storage/issue", issue: null, onlyIf: "save-failed" });
    }
  }, []);

  // Load saved data once, in the browser. (LocalStorage doesn't exist on the server.)
  useEffect(() => {
    const result = loadState(now());
    canSaveRef.current = result.status !== "unavailable";
    if (result.status === "loaded") {
      // Repaired data is saved back (savedRef stays null), so the fix sticks.
      if (result.repaired === 0) savedRef.current = result.state;
      dispatch({ type: "storage/loaded", state: result.state, issue: result.repaired > 0 ? "repaired" : null });
    } else {
      // First visit, unreadable data or blocked storage: start with the starter list.
      const issue = result.status === "empty" ? null : result.status;
      dispatch({ type: "storage/loaded", state: createStarterState(now()), issue });
    }
  }, []);

  // Autosave shortly after each change.
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(flush, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [state, ready, flush]);

  // Save immediately when the tab is hidden or closed, so a quick refresh never loses the last change.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [flush]);

  // Another tab saved changes: show them here too, so the tabs don't overwrite each other.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || event.newValue === null) return;
      const result = parseStored(event.newValue, now());
      if (result.status !== "loaded") return;
      savedRef.current = result.state;
      dispatch({ type: "state/replace", state: result.state });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Ids and timestamps are created here, inside event handlers, never during render.
  const actions = useMemo<TodoActions>(
    () => ({
      addList: (fields) => {
        const id = createId();
        dispatch({ type: "list/add", id, now: now(), fields });
        return id;
      },
      updateList: (id, fields) => dispatch({ type: "list/update", id, now: now(), fields }),
      deleteList: (id) => dispatch({ type: "list/delete", id }),
      setActiveList: (id) => dispatch({ type: "list/setActive", id }),
      addTask: (fields) => dispatch({ type: "task/add", id: createId(), now: now(), fields }),
      addTasks: (listId, tasks) =>
        dispatch({
          type: "task/addMany",
          listId,
          now: now(),
          items: tasks.map((fields) => ({ id: createId(), fields })),
        }),
      updateTask: (id, fields) => dispatch({ type: "task/update", id, now: now(), fields }),
      toggleTask: (id) => dispatch({ type: "task/toggle", id, now: now() }),
      deleteTask: (id) => dispatch({ type: "task/delete", id }),
      restoreTask: (task) => dispatch({ type: "task/restore", task }),
      moveTask: (id, direction) => dispatch({ type: "task/move", id, direction }),
      reorderTask: (id, targetId, placement) => dispatch({ type: "task/reorder", id, targetId, placement }),
      clearCompleted: (listId) => dispatch({ type: "task/clearCompleted", listId }),
      addCategory: (name) => dispatch({ type: "category/add", name }),
      deleteCategory: (name) => dispatch({ type: "category/delete", name }),
      replaceAll: (next) => dispatch({ type: "state/replace", state: next }),
      resetAll: () => dispatch({ type: "state/replace", state: createStarterState(now()) }),
    }),
    [],
  );

  const dismissStorageIssue = useCallback(() => dispatch({ type: "storage/issue", issue: null }), []);
  const value = useMemo(
    () => ({ state, actions, ready, storageIssue, dismissStorageIssue }),
    [state, actions, ready, storageIssue, dismissStorageIssue],
  );
  return <TodoContext value={value}>{children}</TodoContext>;
}
