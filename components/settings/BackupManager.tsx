"use client";

import { useCallback, useRef, useState, type ChangeEvent } from "react";
import { AlertCircle, Download, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Toast } from "@/components/ui/Toast";
import { useTodos } from "@/hooks/useTodos";
import { backupFileName, createBackup, MAX_BACKUP_BYTES, parseBackup } from "@/services/storage";
import type { TodoState } from "@/types/task";
import { localToday } from "@/utils/date";
import { downloadText } from "@/utils/download";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const describe = (s: TodoState) => `${plural(s.lists.length, "list")} and ${plural(s.tasks.length, "task")}`;

type Pending =
  | { kind: "import"; state: TodoState; message: string }
  | { kind: "reset"; message: string };

/** Export, import and reset for the data saved in this browser. */
export function BackupManager() {
  const { state, actions, ready } = useTodos();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string; undo?: TodoState } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const showToast = (message: string, undo?: TodoState) => setToast({ id: Date.now(), message, undo });

  function exportBackup() {
    downloadText(backupFileName(localToday()), createBackup(state, new Date().toISOString()));
    setError(null);
    showToast(`Backup downloaded (${describe(state)})`);
  }

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so choosing the same file again still triggers a change
    if (!file) return;
    setError(null);
    if (file.size > MAX_BACKUP_BYTES) {
      setError("That file is too large to be a Checkpoint backup (over 5 MB).");
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setError("Couldn't read that file. Please try again.");
      return;
    }
    const result = parseBackup(text, new Date().toISOString());
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const exported = result.exportedAt
      ? `, exported ${new Date(result.exportedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
      : "";
    const fixed = result.repaired > 0 ? ` ${plural(result.repaired, "damaged item")} will be fixed or skipped.` : "";
    setPending({
      kind: "import",
      state: result.state,
      message: `Everything in this browser (${describe(state)}) will be replaced by the backup (${describe(result.state)}${exported}).${fixed} You can undo right after.`,
    });
  }

  function confirmPending() {
    if (!pending) return;
    const previous = state;
    if (pending.kind === "import") {
      actions.replaceAll(pending.state);
      showToast(`Backup restored: ${describe(pending.state)}`, previous);
    } else {
      actions.resetAll();
      showToast("All lists and tasks deleted", previous);
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-zinc-600">
        Saved automatically in this browser:{" "}
        <span className="font-medium text-zinc-900">{ready ? describe(state) : "loading…"}</span>.
      </p>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={exportBackup} disabled={!ready}>
          <Download className="size-4" aria-hidden />
          Export JSON
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={!ready}>
          <Upload className="size-4" aria-hidden />
          Import JSON
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={(e) => void chooseFile(e)}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
        />
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-5">
        <div>
          <p className="text-sm font-medium text-zinc-900">Start over</p>
          <p className="text-sm text-zinc-500">Delete all lists, tasks and custom categories in this browser.</p>
        </div>
        <Button
          variant="danger-ghost"
          disabled={!ready}
          onClick={() =>
            setPending({
              kind: "reset",
              message: `This deletes ${describe(state)} from this browser and brings back the Getting started list. Export a backup first if you might need them. You can undo right after.`,
            })
          }
        >
          <RotateCcw className="size-4" aria-hidden />
          Delete all data
        </Button>
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.kind === "import" ? "Restore this backup?" : "Delete all data?"}
        message={pending?.message ?? ""}
        confirmLabel={pending?.kind === "import" ? "Replace my data" : "Delete everything"}
        onConfirm={confirmPending}
        onClose={() => setPending(null)}
      />

      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          actionLabel={toast.undo ? "Undo" : undefined}
          onAction={toast.undo ? () => actions.replaceAll(toast.undo!) : undefined}
          onDismiss={hideToast}
        />
      )}
    </div>
  );
}
