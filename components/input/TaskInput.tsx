"use client";

import { useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import { AlertCircle, ClipboardPaste, Info, Keyboard, Loader2, MessageCircle, Mic, RotateCcw, Undo2, WandSparkles, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTodos } from "@/hooks/useTodos";
import { MAX_INPUT_LENGTH } from "@/lib/constants";
import { ExtractionError, requestExtraction } from "@/services/ai/client";
import type { ExtractedTask } from "@/types/ai";
import type { InputMode } from "@/types/task";
import { cn } from "@/utils/cn";
import { cleanWhatsAppChat } from "@/utils/whatsapp";
import { ExtractionReview, NEW_LIST } from "./ExtractionReview";
import { VoicePanel } from "./VoicePanel";

const MODES: { id: InputMode; label: string; icon: LucideIcon; placeholder: string }[] = [
  {
    id: "type",
    label: "Type",
    icon: Keyboard,
    placeholder:
      "Write everything you need to do… e.g. finish the DBMS assignment by Friday, buy groceries and call mom tonight",
  },
  {
    id: "speak",
    label: "Speak",
    icon: Mic,
    placeholder: "Your words will appear here as you speak. You can edit them before creating tasks.",
  },
  {
    id: "paste",
    label: "Paste",
    icon: ClipboardPaste,
    placeholder:
      "Paste a copied WhatsApp chat or notes here…\n\n[16/12/26, 9:41 am] Rahul: can you bring the charger and print the report?",
  },
];

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "review"; tasks: ExtractedTask[] }
  | { kind: "empty" }
  | { kind: "error"; message: string; retryable: boolean };

/** Shown after a WhatsApp chat was cleaned on paste, with a way to restore the original. */
interface PasteNote {
  summary: string;
  undoText: string;
}

/** Replaces the selection in `value` with `insert`, keeping the result within the length limit. */
function insertAt(value: string, start: number, end: number, insert: string): string {
  return (value.slice(0, start) + insert + value.slice(end)).slice(0, MAX_INPUT_LENGTH);
}

/**
 * Appends a recognised phrase on its own line. Browsers rarely add punctuation,
 * so a pause in speech is the best hint that a new thought started.
 */
function appendSpeech(value: string, phrase: string): string {
  const base = value.trimEnd();
  return (base ? `${base}\n${phrase}` : phrase).slice(0, MAX_INPUT_LENGTH);
}

/**
 * The main "brain dump" box. Sends the text to /api/extract-tasks, then shows
 * the suggested tasks for review. Nothing is added until the user confirms.
 */
export function TaskInput({ onAdded }: { onAdded: (message: string) => void }) {
  const { state, actions } = useTodos();
  const [mode, setMode] = useState<InputMode>("type");
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [speechLang, setSpeechLang] = useState("en-IN");
  const [pasteNote, setPasteNote] = useState<PasteNote | null>(null);
  const [clipboardError, setClipboardError] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const textareaId = useId();
  const current = MODES.find((m) => m.id === mode) ?? MODES[0];
  const trimmed = text.trim();
  const loading = status.kind === "loading";

  // Cancel an in-flight request if the user leaves the page.
  useEffect(() => () => abortRef.current?.abort(), []);

  async function extract() {
    if (!trimmed || loading) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus({ kind: "loading" });

    try {
      const tasks = await requestExtraction(trimmed, state.customCategories, controller.signal);
      setStatus(tasks.length > 0 ? { kind: "review", tasks } : { kind: "empty" });
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof Error ? error.message : "Something went wrong. Please try again.";
      const retryable = !(error instanceof ExtractionError && ["invalid_request", "not_configured"].includes(error.code));
      setStatus({ kind: "error", message, retryable });
    }
  }

  function changeText(next: string) {
    setText(next);
    setPasteNote(null);
    setClipboardError(false);
    if (status.kind === "error" || status.kind === "empty") setStatus({ kind: "idle" });
  }

  /** Inserts pasted text, cleaning it first if it's a WhatsApp chat. */
  function insertPasted(raw: string, start: number, end: number) {
    const room = MAX_INPUT_LENGTH - (text.length - (end - start));
    const chat = cleanWhatsAppChat(raw, room);
    if (!chat) {
      changeText(insertAt(text, start, end, raw));
      return;
    }
    const undoText = insertAt(text, start, end, raw);
    changeText(insertAt(text, start, end, chat.text));
    const parts = [`${chat.messages} message${chat.messages === 1 ? "" : "s"}`];
    if (chat.removed > 0) parts.push(`${chat.removed} system line${chat.removed === 1 ? "" : "s"} removed`);
    if (chat.truncatedFrom) parts.push(`only the latest ${chat.messages} of ${chat.truncatedFrom} kept (too long)`);
    setPasteNote({ summary: `Cleaned up a WhatsApp chat: ${parts.join(", ")}.`, undoText });
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const raw = event.clipboardData.getData("text/plain");
    if (!raw || !cleanWhatsAppChat(raw)) return; // normal paste
    event.preventDefault();
    const el = event.currentTarget;
    insertPasted(raw, el.selectionStart, el.selectionEnd);
  }

  async function pasteFromClipboard() {
    try {
      const raw = await navigator.clipboard.readText();
      if (!raw.trim()) throw new Error("empty");
      insertPasted(raw, text.length, text.length);
      textareaRef.current?.focus();
    } catch {
      setClipboardError(true);
    }
  }

  function cancel() {
    abortRef.current?.abort();
    setStatus({ kind: "idle" });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void extract();
  }

  function confirm(listId: string, tasks: ExtractedTask[]) {
    let targetId = listId;
    let listName = state.lists.find((l) => l.id === listId)?.name;
    if (listId === NEW_LIST || !listName) {
      listName = "My tasks";
      targetId = actions.addList({ name: listName, color: "indigo" });
    }
    actions.addTasks(targetId, tasks);
    actions.setActiveList(targetId);
    setText("");
    setPasteNote(null);
    setStatus({ kind: "idle" });
    onAdded(`Added ${tasks.length} task${tasks.length === 1 ? "" : "s"} to ${listName}`);
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        aria-busy={loading}
        className="rounded-2xl border border-zinc-200 bg-white shadow-sm transition-shadow focus-within:border-zinc-300 focus-within:shadow-md"
      >
        <div role="tablist" aria-label="Input method" className="flex gap-1 border-b border-zinc-100 p-2">
          {MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              aria-controls={textareaId}
              onClick={() => setMode(id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                mode === id ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>

        {mode === "speak" && (
          <VoicePanel
            lang={speechLang}
            onLangChange={setSpeechLang}
            onText={(phrase) => changeText(appendSpeech(textareaRef.current?.value ?? text, phrase))}
            disabled={loading}
          />
        )}

        {mode === "paste" && (
          <div className="flex flex-wrap items-center gap-3 border-b border-zinc-100 px-4 py-3">
            <MessageCircle className="size-5 shrink-0 text-emerald-600" aria-hidden />
            <p className="min-w-0 flex-1 text-sm text-zinc-600">
              In WhatsApp, select messages and tap <span className="font-medium text-zinc-800">Copy</span>, then
              paste here. Timestamps and system messages are removed for you.
            </p>
            <Button variant="secondary" onClick={() => void pasteFromClipboard()} disabled={loading}>
              <ClipboardPaste className="size-4" aria-hidden />
              Paste
            </Button>
            {clipboardError && (
              <p role="alert" className="w-full text-sm text-rose-700">
                Couldn&apos;t read your clipboard. Click in the box below and press Ctrl + V (or long-press → Paste).
              </p>
            )}
          </div>
        )}

        <label htmlFor={textareaId} className="sr-only">
          What do you need to do?
        </label>
        <textarea
          ref={textareaRef}
          id={textareaId}
          value={text}
          onChange={(e) => changeText(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              void extract();
            }
          }}
          readOnly={loading}
          maxLength={MAX_INPUT_LENGTH}
          rows={5}
          placeholder={current.placeholder}
          className="block w-full resize-none bg-transparent px-4 py-3 text-[15px] leading-relaxed text-zinc-800 placeholder:text-zinc-400 read-only:text-zinc-500 focus:outline-none focus-visible:outline-none"
        />

        {pasteNote && (
          <div role="status" className="flex items-start gap-2 border-t border-emerald-100 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
            <MessageCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p className="flex-1">{pasteNote.summary}</p>
            <button
              type="button"
              onClick={() => {
                setText(pasteNote.undoText);
                setPasteNote(null);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 font-medium hover:bg-emerald-100"
            >
              <Undo2 className="size-3.5" aria-hidden />
              Undo
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-4 py-3">
          <span className="text-xs text-zinc-400 tabular-nums">
            {text.length.toLocaleString("en-US")} / {MAX_INPUT_LENGTH.toLocaleString("en-US")}
            <span className="ml-3 hidden sm:inline">Ctrl + Enter to create</span>
          </span>
          <div className="flex gap-2">
            {loading && (
              <Button variant="ghost" onClick={cancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={!trimmed || loading}>
              {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <WandSparkles className="size-4" aria-hidden />}
              {loading ? "Reading your notes…" : "Create checklist"}
            </Button>
          </div>
        </div>

        {status.kind === "error" && (
          <div role="alert" className="flex items-start gap-2 rounded-b-2xl border-t border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p className="flex-1">{status.message}</p>
            {status.retryable && (
              <button
                type="button"
                onClick={() => void extract()}
                className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 font-medium hover:bg-rose-100"
              >
                <RotateCcw className="size-3.5" aria-hidden />
                Try again
              </button>
            )}
          </div>
        )}

        {status.kind === "empty" && (
          <p role="status" className="flex items-start gap-2 rounded-b-2xl border-t border-zinc-100 bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            No tasks found in that text. Try describing things you need to do, like &ldquo;email the report and buy
            milk&rdquo;.
          </p>
        )}
      </form>

      {status.kind === "review" && (
        <ExtractionReview
          tasks={status.tasks}
          lists={[...state.lists].sort((a, b) => a.position - b.position)}
          defaultListId={state.activeListId}
          onConfirm={confirm}
          onDiscard={() => setStatus({ kind: "idle" })}
        />
      )}
    </div>
  );
}
