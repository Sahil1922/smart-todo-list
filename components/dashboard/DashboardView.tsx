"use client";

import { useCallback, useMemo, useState } from "react";
import { FolderOpen, Plus } from "lucide-react";
import { TaskInput } from "@/components/input/TaskInput";
import { ListFormModal } from "@/components/lists/ListFormModal";
import { ProgressSummary } from "@/components/tasks/ProgressSummary";
import { TaskChecklist } from "@/components/tasks/TaskChecklist";
import { TaskEditor } from "@/components/tasks/TaskEditor";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Toast } from "@/components/ui/Toast";
import { useTodos } from "@/hooks/useTodos";
import { LIST_COLORS } from "@/lib/constants";
import type { Task } from "@/types/task";
import { cn } from "@/utils/cn";
import { getProgress } from "@/utils/progress";

export function DashboardView() {
  const { state, actions, ready } = useTodos();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creatingList, setCreatingList] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string; undo?: Task } | null>(null);

  const lists = useMemo(() => [...state.lists].sort((a, b) => a.position - b.position), [state.lists]);
  const activeList = lists.find((l) => l.id === state.activeListId) ?? lists[0] ?? null;
  const listTasks = useMemo(
    () => (activeList ? state.tasks.filter((t) => t.listId === activeList.id) : []),
    [state.tasks, activeList],
  );
  const editingTask = state.tasks.find((t) => t.id === editingId) ?? null;

  const deleteTask = useCallback(
    (task: Task) => {
      actions.deleteTask(task.id);
      setToast({ id: Date.now(), message: `Deleted "${task.title}"`, undo: task });
    },
    [actions],
  );
  const dismissToast = useCallback(() => setToast(null), []);
  const showMessage = useCallback((message: string) => setToast({ id: Date.now(), message }), []);

  return (
    <div className="space-y-8">
      <TaskInput onAdded={showMessage} />

      {!ready ? (
        // Saved lists load right after the page appears.
        <div className="space-y-4" aria-busy="true" aria-label="Loading your lists">
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
          </div>
          <Skeleton className="h-64" />
        </div>
      ) : activeList ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <ProgressSummary progress={getProgress(listTasks)} label={activeList.name} />
            <ProgressSummary progress={getProgress(state.tasks)} label="All lists" />
          </div>

          <section aria-labelledby="checklist-heading">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 id="checklist-heading" className="font-semibold text-zinc-900">
                Checklist
              </h2>
              <div className="-mx-1 flex max-w-full items-center gap-1 overflow-x-auto px-1 py-0.5" role="group" aria-label="Choose a list">
                {lists.map((list) => (
                  <button
                    key={list.id}
                    type="button"
                    aria-pressed={list.id === activeList.id}
                    onClick={() => actions.setActiveList(list.id)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1 text-sm font-medium transition-colors",
                      list.id === activeList.id
                        ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200"
                        : "text-zinc-500 hover:text-zinc-900",
                    )}
                  >
                    <span className={cn("size-2 rounded-full", LIST_COLORS[list.color].dot)} aria-hidden />
                    {list.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCreatingList(true)}
                  aria-label="New list"
                  title="New list"
                  className="grid size-7 shrink-0 place-items-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <Plus className="size-4" aria-hidden />
                </button>
              </div>
            </div>

            <TaskChecklist
              listId={activeList.id}
              tasks={listTasks}
              onEdit={(task) => setEditingId(task.id)}
              onDelete={deleteTask}
            />
          </section>
        </>
      ) : (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-200 bg-white px-6 py-14 text-center">
          <FolderOpen className="size-8 text-zinc-300" aria-hidden />
          <p className="mt-3 font-medium text-zinc-800">Create your first list</p>
          <p className="mt-1 max-w-sm text-sm text-zinc-500">Lists keep things separate, like College, Work or Groceries.</p>
          <Button className="mt-5" onClick={() => setCreatingList(true)}>
            <Plus className="size-4" aria-hidden />
            New list
          </Button>
        </div>
      )}

      <TaskEditor task={editingTask} onClose={() => setEditingId(null)} onDelete={deleteTask} />
      <ListFormModal open={creatingList} onClose={() => setCreatingList(false)} onSubmit={actions.addList} />
      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          actionLabel={toast.undo ? "Undo" : undefined}
          onAction={toast.undo ? () => actions.restoreTask(toast.undo!) : undefined}
          onDismiss={dismissToast}
        />
      )}
    </div>
  );
}
