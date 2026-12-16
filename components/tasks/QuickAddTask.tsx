"use client";

import { useId, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { useTodos } from "@/hooks/useTodos";
import { cleanLine, LIMITS } from "@/utils/validation";

/** One-line "Add a task" row. Press Enter to add; focus stays for the next one. */
export function QuickAddTask({ listId }: { listId: string }) {
  const { actions } = useTodos();
  const [title, setTitle] = useState("");
  const id = useId();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const clean = cleanLine(title, LIMITS.taskTitle);
    if (!clean) return;
    actions.addTask({
      listId,
      title: clean,
      description: null,
      category: "Personal",
      priority: "medium",
      dueDate: null,
      dueTime: null,
    });
    setTitle("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-3 px-4 py-2.5">
      <Plus className="size-5 shrink-0 text-zinc-400" aria-hidden />
      <label htmlFor={id} className="sr-only">
        Add a task
      </label>
      <input
        id={id}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={LIMITS.taskTitle}
        placeholder="Add a task"
        enterKeyHint="done"
        className="h-8 min-w-0 flex-1 bg-transparent text-[15px] text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus-visible:outline-none"
      />
      {title.trim() && (
        <button type="submit" className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50">
          Add ↵
        </button>
      )}
    </form>
  );
}
