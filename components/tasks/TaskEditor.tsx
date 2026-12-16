"use client";

import { useId, useState, type FormEvent } from "react";
import { Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Select, TextArea, TextInput } from "@/components/ui/fields";
import { Modal } from "@/components/ui/Modal";
import { useTodos } from "@/hooks/useTodos";
import { PRIORITIES, PRIORITY_META } from "@/lib/constants";
import { allCategories } from "@/services/todoReducer";
import type { Priority, Task, TaskFields } from "@/types/task";
import { cn } from "@/utils/cn";
import { cleanLine, LIMITS } from "@/utils/validation";

const NEW_CATEGORY = "__new__";

/** Dialog to edit an existing task: every field, plus delete. */
export function TaskEditor({
  task,
  onClose,
  onDelete,
}: {
  task: Task | null;
  onClose: () => void;
  onDelete: (task: Task) => void;
}) {
  return (
    <Modal open={task !== null} onClose={onClose} title="Edit task" className="max-w-lg">
      {task && <TaskEditorForm key={task.id} task={task} onClose={onClose} onDelete={onDelete} />}
    </Modal>
  );
}

function TaskEditorForm({
  task,
  onClose,
  onDelete,
}: {
  task: Task;
  onClose: () => void;
  onDelete: (task: Task) => void;
}) {
  const { state, actions } = useTodos();
  const id = useId();
  const [fields, setFields] = useState<TaskFields>({
    listId: task.listId,
    title: task.title,
    description: task.description ?? "",
    category: task.category,
    priority: task.priority,
    dueDate: task.dueDate,
    dueTime: task.dueTime,
  });
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");

  const categories = allCategories(state);
  const canSave = cleanLine(fields.title, LIMITS.taskTitle) !== "";
  const set = <K extends keyof TaskFields>(key: K, value: TaskFields[K]) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    actions.updateTask(task.id, fields);
    onClose();
  }

  function addCategory() {
    const name = cleanLine(newCategory, LIMITS.categoryName);
    if (!name) return;
    // Reuse an existing category with the same name (any case) instead of duplicating it.
    const existing = categories.find((c) => c.toLowerCase() === name.toLowerCase());
    if (!existing) actions.addCategory(name);
    set("category", existing ?? name);
    setAddingCategory(false);
    setNewCategory("");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Title" htmlFor={`${id}-title`}>
        <TextInput
          id={`${id}-title`}
          value={fields.title}
          onChange={(e) => set("title", e.target.value)}
          maxLength={LIMITS.taskTitle}
          required
          data-autofocus
        />
      </Field>

      <Field label="Notes" htmlFor={`${id}-desc`}>
        <TextArea
          id={`${id}-desc`}
          rows={3}
          value={fields.description ?? ""}
          onChange={(e) => set("description", e.target.value)}
          maxLength={LIMITS.taskDescription}
          placeholder="Optional details"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="List" htmlFor={`${id}-list`}>
          <Select id={`${id}-list`} value={fields.listId} onChange={(e) => set("listId", e.target.value)}>
            {state.lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Category" htmlFor={`${id}-category`}>
          {addingCategory ? (
            <div className="flex gap-1.5">
              <TextInput
                id={`${id}-category`}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCategory();
                  }
                  if (e.key === "Escape") {
                    e.preventDefault();
                    setAddingCategory(false);
                  }
                }}
                maxLength={LIMITS.categoryName}
                placeholder="New category"
                autoFocus
              />
              <Button size="md" variant="secondary" onClick={addCategory} disabled={!newCategory.trim()}>
                Add
              </Button>
              <button
                type="button"
                onClick={() => setAddingCategory(false)}
                aria-label="Cancel new category"
                className="grid size-10 shrink-0 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-100"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          ) : (
            <Select
              id={`${id}-category`}
              value={fields.category}
              onChange={(e) =>
                e.target.value === NEW_CATEGORY ? setAddingCategory(true) : set("category", e.target.value)
              }
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value={NEW_CATEGORY}>+ New category…</option>
            </Select>
          )}
        </Field>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-zinc-700">Priority</legend>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-100 p-1">
          {PRIORITIES.map((p: Priority) => (
            <label
              key={p}
              className={cn(
                "flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-indigo-500",
                fields.priority === p ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800",
              )}
            >
              <input
                type="radio"
                name={`${id}-priority`}
                value={p}
                checked={fields.priority === p}
                onChange={() => set("priority", p)}
                className="sr-only"
              />
              <span className={cn("size-2 rounded-full", PRIORITY_META[p].dotClassName)} aria-hidden />
              {PRIORITY_META[p].label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Due date" htmlFor={`${id}-date`}>
          <TextInput
            id={`${id}-date`}
            type="date"
            value={fields.dueDate ?? ""}
            onChange={(e) => {
              const value = e.target.value || null;
              setFields((prev) => ({ ...prev, dueDate: value, dueTime: value ? prev.dueTime : null }));
            }}
          />
        </Field>
        <Field label="Time" htmlFor={`${id}-time`} hint={!fields.dueDate ? "Set a date first" : undefined}>
          <TextInput
            id={`${id}-time`}
            type="time"
            value={fields.dueTime ?? ""}
            disabled={!fields.dueDate}
            onChange={(e) => set("dueTime", e.target.value || null)}
          />
        </Field>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2">
        <Button
          variant="danger-ghost"
          onClick={() => {
            onDelete(task);
            onClose();
          }}
        >
          <Trash2 className="size-4" aria-hidden />
          Delete
        </Button>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSave}>
            Save
          </Button>
        </div>
      </div>
    </form>
  );
}
