"use client";

import { useId, useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/fields";
import { Modal } from "@/components/ui/Modal";
import { LIST_COLORS } from "@/lib/constants";
import type { ListColor, ListFields, TaskList } from "@/types/task";
import { cn } from "@/utils/cn";
import { cleanLine, LIMITS } from "@/utils/validation";

const COLORS = Object.keys(LIST_COLORS) as ListColor[];

/** Create a list (no `list`) or rename/recolour one. */
export function ListFormModal({
  open,
  list,
  onClose,
  onSubmit,
}: {
  open: boolean;
  list?: TaskList | null;
  onClose: () => void;
  onSubmit: (fields: ListFields) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={list ? "Edit list" : "New list"}>
      <ListForm key={list?.id ?? "new"} list={list} onClose={onClose} onSubmit={onSubmit} />
    </Modal>
  );
}

function ListForm({
  list,
  onClose,
  onSubmit,
}: {
  list?: TaskList | null;
  onClose: () => void;
  onSubmit: (fields: ListFields) => void;
}) {
  const id = useId();
  const [name, setName] = useState(list?.name ?? "");
  const [color, setColor] = useState<ListColor>(list?.color ?? "indigo");
  const clean = cleanLine(name, LIMITS.listName);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!clean) return;
    onSubmit({ name: clean, color });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="Name" htmlFor={`${id}-name`}>
        <TextInput
          id={`${id}-name`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={LIMITS.listName}
          placeholder="e.g. College, Groceries, Side project"
          required
          data-autofocus
        />
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-zinc-700">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <label
              key={c}
              className={cn(
                "grid size-8 cursor-pointer place-items-center rounded-full text-white ring-offset-2 transition has-focus-visible:ring-2 has-focus-visible:ring-indigo-500",
                LIST_COLORS[c].dot,
                color === c && "ring-2 ring-zinc-900",
              )}
            >
              <input
                type="radio"
                name={`${id}-color`}
                value={c}
                checked={color === c}
                onChange={() => setColor(c)}
                className="sr-only"
                aria-label={c}
              />
              {color === c && <Check className="size-4" strokeWidth={3} aria-hidden />}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!clean}>
          {list ? "Save" : "Create list"}
        </Button>
      </div>
    </form>
  );
}
