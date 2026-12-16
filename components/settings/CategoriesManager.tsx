"use client";

import { useId, useState, type FormEvent } from "react";
import { Lock, Plus, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TextInput } from "@/components/ui/fields";
import { useTodos } from "@/hooks/useTodos";
import { DEFAULT_CATEGORIES } from "@/lib/constants";
import { FALLBACK_CATEGORY } from "@/services/todoReducer";
import { cleanLine, LIMITS } from "@/utils/validation";

const chip = "inline-flex items-center gap-1.5 rounded-lg py-1 text-sm";

export function CategoriesManager() {
  const { state, actions } = useTodos();
  const id = useId();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const usage = (category: string) => state.tasks.filter((t) => t.category === category).length;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const clean = cleanLine(name, LIMITS.categoryName);
    if (!clean) return;
    const exists = [...DEFAULT_CATEGORIES, ...state.customCategories].some(
      (c) => c.toLowerCase() === clean.toLowerCase(),
    );
    if (exists) {
      setError(`"${clean}" already exists.`);
      return;
    }
    actions.addCategory(clean);
    setName("");
    setError(null);
  }

  function requestDelete(category: string) {
    // Only ask for confirmation when tasks would be affected.
    if (usage(category) > 0) setDeleting(category);
    else actions.deleteCategory(category);
  }

  return (
    <div className="space-y-5">
      <ul className="flex flex-wrap gap-2" aria-label="Categories">
        {DEFAULT_CATEGORIES.map((c) => (
          <li key={c} className={`${chip} bg-zinc-100 px-2.5 text-zinc-700`} title="Built-in category">
            <Lock className="size-3.5 text-zinc-400" aria-hidden />
            {c}
          </li>
        ))}
        {state.customCategories.map((c) => (
          <li key={c} className={`${chip} bg-indigo-50 pr-1 pl-2.5 text-indigo-800 ring-1 ring-indigo-200`}>
            <Tag className="size-3.5" aria-hidden />
            {c}
            <button
              type="button"
              onClick={() => requestDelete(c)}
              aria-label={`Delete category "${c}"`}
              className="grid size-6 place-items-center rounded-md text-indigo-400 hover:bg-indigo-100 hover:text-indigo-700"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={handleSubmit} className="flex max-w-sm gap-2">
        <label htmlFor={id} className="sr-only">
          New category name
        </label>
        <TextInput
          id={id}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          maxLength={LIMITS.categoryName}
          placeholder="Add a category, e.g. Gym"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <Button type="submit" variant="secondary" disabled={!name.trim()}>
          <Plus className="size-4" aria-hidden />
          Add
        </Button>
      </form>
      {error && (
        <p id={`${id}-error`} className="-mt-3 text-sm text-rose-600">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete "${deleting ?? ""}"?`}
        message={
          deleting
            ? `${usage(deleting)} task${usage(deleting) === 1 ? " uses" : "s use"} this category. ${usage(deleting) === 1 ? "It" : "They"} will move to ${FALLBACK_CATEGORY}.`
            : ""
        }
        confirmLabel="Delete category"
        onConfirm={() => deleting && actions.deleteCategory(deleting)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
