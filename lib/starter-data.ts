import type { Task, TodoState } from "@/types/task";

/**
 * What a first-time visitor sees: one short "Getting started" list that
 * teaches the app by doing, instead of fake personal tasks they'd have to
 * delete. Only used when nothing is saved yet.
 */
export function createStarterState(now: string): TodoState {
  const listId = "getting-started";
  const items: Pick<Task, "title" | "description" | "category" | "priority" | "completed">[] = [
    { title: "Open Checkpoint", description: null, category: "Personal", priority: "low", completed: true },
    {
      title: "Tick this checkpoint when it's done",
      description: "Click the circle on the left. Completed tasks move to the bottom.",
      category: "Personal",
      priority: "medium",
      completed: false,
    },
    {
      title: "Describe your day in the box above",
      description: "Try: \"finish the report by Friday, buy milk and call mom tonight\", then press Create checklist.",
      category: "Personal",
      priority: "high",
      completed: false,
    },
    {
      title: "Try speaking, or paste a WhatsApp chat",
      description: "Use the Speak and Paste tabs above the text box.",
      category: "Personal",
      priority: "medium",
      completed: false,
    },
    {
      title: "Click a task to edit its date, priority or category",
      description: null,
      category: "Personal",
      priority: "low",
      completed: false,
    },
    {
      title: "Export a backup from Settings",
      description: "Your lists are saved in this browser only. A backup file keeps them safe.",
      category: "Personal",
      priority: "low",
      completed: false,
    },
  ];

  return {
    lists: [{ id: listId, name: "Getting started", color: "indigo", position: 0, createdAt: now, updatedAt: now }],
    tasks: items.map((item, index) => ({
      ...item,
      id: `getting-started-${index + 1}`,
      listId,
      dueDate: null,
      dueTime: null,
      position: index,
      createdAt: now,
      updatedAt: now,
    })),
    customCategories: [],
    activeListId: listId,
  };
}
