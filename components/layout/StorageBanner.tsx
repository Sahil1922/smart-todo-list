"use client";

import { AlertTriangle, Download, X } from "lucide-react";
import type { StorageIssue } from "@/components/providers/TodoProvider";
import { useTodos } from "@/hooks/useTodos";
import { CORRUPT_KEY } from "@/services/storage";
import { downloadText } from "@/utils/download";

const MESSAGES: Record<StorageIssue, string> = {
  repaired: "Some saved items were damaged and have been fixed or skipped. Everything else is as you left it.",
  unreadable:
    "Your saved lists couldn't be read, so Checkpoint started fresh. A copy of the old data was kept: download it to keep it or to send it for help.",
  unavailable:
    "This browser is blocking storage (often in private mode), so changes will be lost when you close the page. Export a backup in Settings to keep them.",
  "save-failed":
    "Couldn't save your latest changes: browser storage may be full. Export a backup in Settings so nothing is lost.",
};

function downloadUnreadableCopy() {
  try {
    const raw = window.localStorage.getItem(CORRUPT_KEY);
    if (raw) downloadText("checkpoint-unreadable-data.txt", raw, "text/plain");
  } catch {
    // Storage blocked: nothing to download.
  }
}

/** Banner shown above every app page when loading or saving had a problem. */
export function StorageBanner() {
  const { storageIssue, dismissStorageIssue } = useTodos();
  if (!storageIssue) return null;

  return (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
          <div className="flex-1">
            <p>{MESSAGES[storageIssue]}</p>
            {storageIssue === "unreadable" && (
              <button
                type="button"
                onClick={downloadUnreadableCopy}
                className="mt-2 inline-flex items-center gap-1.5 rounded-md font-medium text-amber-900 underline underline-offset-2 hover:text-amber-700"
              >
                <Download className="size-3.5" aria-hidden />
                Download old data
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={dismissStorageIssue}
            aria-label="Dismiss"
            className="grid size-6 shrink-0 place-items-center rounded-md text-amber-700 hover:bg-amber-100"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
  );
}
