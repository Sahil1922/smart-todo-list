"use client";

import { useState } from "react";
import { useTodos } from "@/hooks/useTodos";
import type { Task } from "@/types/task";
import { QuickAddTask } from "./QuickAddTask";
import { TaskItem, type DropPlacement } from "./TaskItem";

const byPosition = (a: Task, b: Task) => a.position - b.position;

interface DropTarget {
  id: string;
  placement: DropPlacement;
}

/**
 * A list's tasks: pending first (with "Add a task" underneath), then a
 * Completed section. Tasks can be reordered by drag-and-drop (mouse) or with
 * the up/down buttons (keyboard and touch), within their own section.
 */
export function TaskChecklist({
  listId,
  tasks,
  onEdit,
  onDelete,
}: {
  listId: string;
  tasks: readonly Task[];
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { actions } = useTodos();
  const [dragging, setDragging] = useState<Task | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  const pending = tasks.filter((t) => !t.completed).sort(byPosition);
  const completed = tasks.filter((t) => t.completed).sort(byPosition);

  function endDrag() {
    setDragging(null);
    setDropTarget(null);
  }

  function renderGroup(group: Task[]) {
    return group.map((task, index) => (
      <TaskItem
        key={task.id}
        task={task}
        isFirst={index === 0}
        isLast={index === group.length - 1}
        dropIndicator={dropTarget?.id === task.id ? dropTarget.placement : null}
        onToggle={actions.toggleTask}
        onEdit={onEdit}
        onDelete={onDelete}
        onMove={actions.moveTask}
        onDragStart={setDragging}
        onDragOver={(target, placement) => {
          // Only show a drop line where the reducer would accept the move.
          const valid = dragging && dragging.id !== target.id && dragging.completed === target.completed;
          setDropTarget(valid ? { id: target.id, placement } : null);
        }}
        onDrop={() => {
          if (dragging && dropTarget) actions.reorderTask(dragging.id, dropTarget.id, dropTarget.placement);
          endDrag();
        }}
        onDragEnd={endDrag}
      />
    ));
  }

  return (
    <div className="space-y-6">
      <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {renderGroup(pending)}
        <li>
          <QuickAddTask listId={listId} />
        </li>
      </ul>

      {pending.length === 0 && completed.length === 0 && (
        <p className="text-center text-sm text-zinc-500">
          No tasks here yet. Add one above, or write everything at the top and let AI split it up.
        </p>
      )}

      {completed.length > 0 && (
        <section aria-label="Completed tasks">
          <div className="mb-2 flex items-center justify-between px-1">
            <h3 className="text-sm font-medium text-zinc-500">
              Completed <span className="tabular-nums text-zinc-400">· {completed.length}</span>
            </h3>
            <button
              type="button"
              onClick={() => actions.clearCompleted(listId)}
              className="rounded-md px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
            >
              Clear completed
            </button>
          </div>
          <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
            {renderGroup(completed)}
          </ul>
        </section>
      )}
    </div>
  );
}
