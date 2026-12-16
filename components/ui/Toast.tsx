"use client";

import { useEffect } from "react";

/** A single bottom toast with an optional action (e.g. Undo). Auto-hides. */
export function Toast({
  message,
  actionLabel,
  onAction,
  onDismiss,
  duration = 8000,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  duration?: number;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [message, duration, onDismiss]);

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-20 z-30 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-4 rounded-xl bg-zinc-900 py-2.5 pr-2.5 pl-4 text-sm text-white shadow-lg md:bottom-6"
    >
      <span className="truncate">{message}</span>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={() => {
            onAction();
            onDismiss();
          }}
          className="rounded-lg px-2.5 py-1 font-medium text-indigo-300 hover:bg-white/10"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
