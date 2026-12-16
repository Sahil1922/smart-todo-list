"use client";

import { useEffect, useId } from "react";
import { AlertCircle, Mic, Square } from "lucide-react";
import { SPEECH_LANGUAGES, useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { cn } from "@/utils/cn";

/**
 * Mic controls for the Speak tab. Recognised speech is appended to the main
 * text box via `onText`, where it can be edited before creating tasks.
 */
export function VoicePanel({
  lang,
  onLangChange,
  onText,
  disabled,
}: {
  lang: string;
  onLangChange: (lang: string) => void;
  onText: (text: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const speech = useSpeechRecognition({ lang, onFinalText: onText });
  const { listening, stop } = speech;

  // Stop recording once the text is sent to the AI.
  useEffect(() => {
    if (disabled && listening) stop();
  }, [disabled, listening, stop]);

  if (speech.supported === null) {
    // Still checking support (first render): reserve the space quietly.
    return <div className="h-[72px] border-b border-zinc-100" aria-hidden />;
  }

  if (!speech.supported) {
    return (
      <div className="flex items-start gap-3 border-b border-zinc-100 px-4 py-3 text-sm text-zinc-600">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden />
        <p>
          Voice input isn&apos;t available in this browser. Try Chrome, Edge or Safari, or use the microphone
          button on your phone&apos;s keyboard to dictate into the box below.
        </p>
      </div>
    );
  }

  return (
    <div className="border-b border-zinc-100 px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={speech.listening ? speech.stop : speech.start}
          disabled={disabled && !speech.listening}
          aria-pressed={speech.listening}
          aria-label={speech.listening ? "Stop recording" : "Start recording"}
          className={cn(
            "relative grid size-11 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-50",
            speech.listening ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-rose-50 text-rose-600 hover:bg-rose-100",
          )}
        >
          {speech.listening && <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/40" aria-hidden />}
          {speech.listening ? <Square className="relative size-4 fill-current" aria-hidden /> : <Mic className="size-5" aria-hidden />}
        </button>

        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-sm font-medium text-zinc-800">
            {speech.listening ? "Listening… speak naturally" : "Tap the mic and say what you need to do"}
          </p>
          <p className="line-clamp-2 text-sm text-zinc-500">
            {speech.listening
              ? speech.interim || "Your words will appear in the box below."
              : "You can edit the text before creating tasks."}
          </p>
        </div>

        <label htmlFor={`${id}-lang`} className="sr-only">
          Speech language
        </label>
        <select
          id={`${id}-lang`}
          value={lang}
          onChange={(e) => onLangChange(e.target.value)}
          disabled={speech.listening}
          className="h-8 rounded-lg border border-zinc-200 bg-white px-2 text-xs text-zinc-700 disabled:opacity-50"
        >
          {SPEECH_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      {speech.error && (
        <p role="alert" className="mt-2 flex items-start gap-2 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {speech.error}
        </p>
      )}
    </div>
  );
}
