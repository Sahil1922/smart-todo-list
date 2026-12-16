"use client";

import { useId, useState } from "react";
import { Calendar, Check, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/fields";
import { LIST_COLORS, PRIORITY_META } from "@/lib/constants";
import type { ExtractedTask } from "@/types/ai";
import type { TaskList } from "@/types/task";
import { cn } from "@/utils/cn";
import { formatDue } from "@/utils/date";
import { cleanLine, LIMITS } from "@/utils/validation";

interface Row extends ExtractedTask {
  key: number;
  included: boolean;
}

/** New list option used when the user has no lists yet (or wants a fresh one). */
export const NEW_LIST = "__new_list__";

/**
 * Shows AI-suggested tasks for review before anything is saved: untick to
 * skip, edit titles inline, pick the destination list. Finer edits (dates,
 * category…) can be made afterwards in the task editor.
 */
export function ExtractionReview({
  tasks,
  lists,
  defaultListId,
  onConfirm,
  onDiscard,
}: {
  tasks: ExtractedTask[];
  lists: TaskList[];
  defaultListId: string | null;
  onConfirm: (listId: string, tasks: ExtractedTask[]) => void;
  onDiscard: () => void;
}) {
  const id = useId();
  const [rows, setRows] = useState<Row[]>(() => tasks.map((t, i) => ({ ...t, key: i, included: true })));
  const [listId, setListId] = useState(defaultListId ?? NEW_LIST);

  const selected = rows.filter((r) => r.included && cleanLine(r.title, LIMITS.taskTitle));
  const update = (key: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="rounded-2xl border border-indigo-200 bg-white shadow-sm ring-4 ring-indigo-50"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
        <h2 id={`${id}-heading`} className="flex items-center gap-2 font-semibold text-zinc-900">
          <Sparkles className="size-4 text-indigo-500" aria-hidden />
          {tasks.length} task{tasks.length === 1 ? "" : "s"} found
        </h2>
        <p className="text-xs text-zinc-500">Untick anything you don&apos;t need, or fix a title.</p>
      </div>

      <ul className="divide-y divide-zinc-100">
        {rows.map((row) => {
          const due = formatDue(row.dueDate, row.dueTime);
          const priority = PRIORITY_META[row.priority];
          return (
            <li key={row.key} className={cn("flex items-start gap-3 px-4 py-3", !row.included && "bg-zinc-50/70")}>
              <button
                type="button"
                role="checkbox"
                aria-checked={row.included}
                aria-label={`Include "${row.title}"`}
                onClick={() => update(row.key, { included: !row.included })}
                className={cn(
                  "mt-1.5 grid size-5 shrink-0 place-items-center rounded-md border-[1.5px] transition-colors",
                  row.included ? "border-indigo-500 bg-indigo-500 text-white" : "border-zinc-300 bg-white text-transparent",
                )}
              >
                <Check className="size-3.5" strokeWidth={3} aria-hidden />
              </button>
              <div className={cn("min-w-0 flex-1", !row.included && "opacity-50")}>
                <label htmlFor={`${id}-t${row.key}`} className="sr-only">
                  Task title
                </label>
                <input
                  id={`${id}-t${row.key}`}
                  value={row.title}
                  onChange={(e) => update(row.key, { title: e.target.value })}
                  maxLength={LIMITS.taskTitle}
                  className="-mx-1.5 w-[calc(100%+0.75rem)] rounded-md px-1.5 py-1 text-[15px] text-zinc-800 hover:bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
                />
                {row.description && <p className="mt-0.5 text-sm text-zinc-500">{row.description}</p>}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge>{row.category}</Badge>
                  <Badge className={priority.className}>
                    <span className={cn("size-1.5 rounded-full", priority.dotClassName)} aria-hidden />
                    {priority.label}
                  </Badge>
                  {due && (
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                      <Calendar className="size-3.5" aria-hidden />
                      {due}
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <label htmlFor={`${id}-list`} className="text-sm text-zinc-500">
            Add to
          </label>
          <Select id={`${id}-list`} value={listId} onChange={(e) => setListId(e.target.value)} className="h-9 w-auto min-w-36">
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
            <option value={NEW_LIST}>+ New list “My tasks”</option>
          </Select>
          {listId !== NEW_LIST && (
            <span
              className={cn("size-2.5 rounded-full", LIST_COLORS[lists.find((l) => l.id === listId)?.color ?? "indigo"].dot)}
              aria-hidden
            />
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onDiscard}>
            <X className="size-4" aria-hidden />
            Discard
          </Button>
          <Button disabled={selected.length === 0} onClick={() => onConfirm(listId, selected)}>
            Add {selected.length} task{selected.length === 1 ? "" : "s"}
          </Button>
        </div>
      </div>
    </section>
  );
}
