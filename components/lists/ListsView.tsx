"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FolderOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTodos } from "@/hooks/useTodos";
import { LIST_COLORS } from "@/lib/constants";
import type { TaskList } from "@/types/task";
import { cn } from "@/utils/cn";
import { getProgress } from "@/utils/progress";
import { ListFormModal } from "./ListFormModal";

const iconButton =
  "grid size-8 place-items-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700";

export function ListsView() {
  const { state, actions, ready } = useTodos();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<TaskList | null>(null);
  const [deleting, setDeleting] = useState<TaskList | null>(null);

  const lists = useMemo(() => [...state.lists].sort((a, b) => a.position - b.position), [state.lists]);
  const countFor = (listId: string) => state.tasks.filter((t) => t.listId === listId).length;

  function openList(list: TaskList) {
    actions.setActiveList(list.id);
    router.push("/dashboard");
  }

  return (
    <>
      <PageHeader
        title="My Lists"
        description="Keep separate checklists for college, work, home and anything else."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" aria-hidden />
            New list
          </Button>
        }
      />

      {!ready ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading your lists">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : lists.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-200 bg-white px-6 py-14 text-center">
          <FolderOpen className="size-8 text-zinc-300" aria-hidden />
          <p className="mt-3 font-medium text-zinc-800">No lists yet</p>
          <p className="mt-1 text-sm text-zinc-500">Create one to start adding tasks.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lists.map((list) => {
            const progress = getProgress(state.tasks.filter((t) => t.listId === list.id));
            const color = LIST_COLORS[list.color];
            return (
              <li
                key={list.id}
                className="group relative rounded-2xl border border-zinc-200 bg-white p-5 transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 font-semibold text-zinc-900">
                    <button
                      type="button"
                      onClick={() => openList(list)}
                      className="flex max-w-full items-center gap-2 text-left after:absolute after:inset-0 after:rounded-2xl"
                    >
                      <span className={cn("size-2.5 shrink-0 rounded-full", color.dot)} aria-hidden />
                      <span className="truncate">{list.name}</span>
                    </button>
                  </h2>
                  {/* z-10 keeps these above the card-wide click area. */}
                  <div className="relative z-10 -mt-1.5 -mr-2 flex">
                    <button type="button" className={iconButton} onClick={() => setEditing(list)} aria-label={`Edit "${list.name}"`}>
                      <Pencil className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className={cn(iconButton, "hover:bg-rose-50 hover:text-rose-600")}
                      onClick={() => setDeleting(list)}
                      aria-label={`Delete "${list.name}"`}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </div>
                <p className="mt-4 text-sm text-zinc-500">
                  {progress.total === 0 ? (
                    "No tasks yet"
                  ) : (
                    <>
                      <span className="font-medium text-zinc-900 tabular-nums">{progress.completed}</span> of{" "}
                      <span className="tabular-nums">{progress.total}</span> done
                    </>
                  )}
                </p>
                <ProgressBar percent={progress.percent} label={`${list.name} completion`} barClassName={color.bar} className="mt-2" />
              </li>
            );
          })}
        </ul>
      )}

      <ListFormModal open={creating} onClose={() => setCreating(false)} onSubmit={actions.addList} />
      <ListFormModal
        open={editing !== null}
        list={editing}
        onClose={() => setEditing(null)}
        onSubmit={(fields) => editing && actions.updateList(editing.id, fields)}
      />
      <ConfirmDialog
        open={deleting !== null}
        title={`Delete "${deleting?.name ?? ""}"?`}
        message={
          deleting && countFor(deleting.id) > 0
            ? `This also deletes its ${countFor(deleting.id)} task${countFor(deleting.id) === 1 ? "" : "s"}. This can't be undone.`
            : "This can't be undone."
        }
        confirmLabel="Delete list"
        onConfirm={() => deleting && actions.deleteList(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
