export type Priority = "high" | "medium" | "low";

/** Built-in categories. Custom categories are plain strings. */
export type DefaultCategory =
  | "Personal"
  | "Study"
  | "Work"
  | "Shopping"
  | "Projects";

export type Category = DefaultCategory | (string & {});

export interface Task {
  id: string;
  listId: string;
  title: string;
  description: string | null;
  category: Category;
  priority: Priority;
  /** ISO date, e.g. "2026-12-18". Null when no deadline was mentioned. */
  dueDate: string | null;
  /** 24-hour time, e.g. "18:00". Null when no time was mentioned. */
  dueTime: string | null;
  completed: boolean;
  /** Sort order within its list, ascending. */
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskList {
  id: string;
  name: string;
  /** Key into LIST_COLORS. */
  color: ListColor;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export type ListColor = "indigo" | "emerald" | "amber" | "rose" | "sky" | "violet";

export type InputMode = "type" | "speak" | "paste";

export interface Progress {
  total: number;
  completed: number;
  pending: number;
  /** 0–100, rounded. */
  percent: number;
}

/** The fields a user can set on a task. */
export type TaskFields = Pick<
  Task,
  "listId" | "title" | "description" | "category" | "priority" | "dueDate" | "dueTime"
>;

export type ListFields = Pick<TaskList, "name" | "color">;

export interface TodoState {
  lists: TaskList[];
  tasks: Task[];
  /** User-created categories, in addition to DEFAULT_CATEGORIES. */
  customCategories: string[];
  /** The list currently shown on the dashboard. */
  activeListId: string | null;
}
