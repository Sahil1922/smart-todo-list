"use client";

import { useState, type DragEvent } from "react";
import { Calendar, Check, ChevronDown, ChevronUp, GripVertical, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { PRIORITY_META } from "@/lib/constants";
import type { Task } from "@/types/task";
import { cn } from "@/utils/cn";
import { formatDue } from "@/utils/date";

export type DropPlacement = "before" | "after";

export interface TaskItemProps {
  task: Task;
  isFirst: boolean;
  isLast: boolean;
  /** Where a dragged task would land relative to this one, if anywhere. */
  dropIndicator: DropPlacement | null;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onMove: (id: string, direction: "up" | "down") => void;
  onDragStart: (task: Task) => void;
  onDragOver: (task: Task, placement: DropPlacement) => void;
  onDrop: () => void;
  onDragEnd: () => void;
}

const iconButton =
  "grid size-8 place-items-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:pointer-events-none disabled:opacity-30";

export function TaskItem({
  task,
  isFirst,
  isLast,
  dropIndicator,
  onToggle,
  onEdit,
  onDelete,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: TaskItemProps) {
  // The row only becomes draggable while the grip is held, so selecting text still works.
  const [dragArmed, setDragArmed] = useState(false);
  const due = formatDue(task.dueDate, task.dueTime);
  const priority = PRIORITY_META[task.priority];

  function handleDragOver(event: DragEvent<HTMLLIElement>) {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    onDragOver(task, event.clientY < rect.top + rect.height / 2 ? "before" : "after");
  }

  return (
    <li
      draggable={dragArmed}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", task.id);
        onDragStart(task);
      }}
      onDragOver={handleDragOver}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      onDragEnd={() => {
        setDragArmed(false);
        onDragEnd();
      }}
      className={cn(
        "group relative flex items-start gap-2 py-2.5 pr-2 pl-1 transition-colors hover:bg-zinc-50",
        dropIndicator === "before" && "shadow-[inset_0_2px_0_0_var(--color-indigo-500)]",
        dropIndicator === "after" && "shadow-[inset_0_-2px_0_0_var(--color-indigo-500)]",
      )}
    >
      <span
        aria-hidden
        onPointerDown={() => setDragArmed(true)}
        onPointerUp={() => setDragArmed(false)}
        title="Drag to reorder"
        className="task-drag-handle mt-0.5 grid h-6 w-5 shrink-0 cursor-grab place-items-center text-zinc-300 hover:text-zinc-500 active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </span>

      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={`Mark "${task.title}" as ${task.completed ? "not done" : "done"}`}
        onClick={() => onToggle(task.id)}
        className={cn(
          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] transition-colors",
          task.completed
            ? "border-indigo-500 bg-indigo-500 text-white"
            : "border-zinc-300 text-transparent hover:border-indigo-400 hover:text-indigo-300",
        )}
      >
        <Check className="size-3" strokeWidth={3} aria-hidden />
      </button>

      <button
        type="button"
        onClick={() => onEdit(task)}
        className="min-w-0 flex-1 rounded-md text-left"
        aria-label={`Edit "${task.title}"`}
      >
        <p
          className={cn(
            "text-[15px] leading-snug break-words",
            task.completed ? "text-zinc-400 line-through" : "text-zinc-800",
          )}
        >
          {task.title}
        </p>
        {task.description && (
          <p className={cn("mt-0.5 line-clamp-2 text-sm whitespace-pre-line", task.completed ? "text-zinc-300" : "text-zinc-500")}>
            {task.description}
          </p>
        )}
        <span className={cn("mt-1.5 flex flex-wrap items-center gap-1.5", task.completed && "opacity-50")}>
          <Badge>{task.category}</Badge>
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
        </span>
      </button>

      <div className="task-actions flex shrink-0 items-center transition-opacity">
        <button type="button" className={iconButton} disabled={isFirst} onClick={() => onMove(task.id, "up")} aria-label={`Move "${task.title}" up`}>
          <ChevronUp className="size-4" aria-hidden />
        </button>
        <button type="button" className={iconButton} disabled={isLast} onClick={() => onMove(task.id, "down")} aria-label={`Move "${task.title}" down`}>
          <ChevronDown className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          className={cn(iconButton, "hover:bg-rose-50 hover:text-rose-600")}
          onClick={() => onDelete(task)}
          aria-label={`Delete "${task.title}"`}
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
    </li>
  );
}
