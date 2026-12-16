"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/*
 * Minimal types for the Web Speech API: TypeScript's DOM library doesn't
 * include SpeechRecognition yet, and Chrome/Edge/Safari expose it as
 * `webkitSpeechRecognition`.
 */
interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noopSubscribe = () => () => {};

export const SPEECH_LANGUAGES = [
  { code: "en-IN", label: "English (India)" },
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "hi-IN", label: "हिन्दी (Hindi)" },
] as const;

const ERROR_MESSAGES: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it from the icon in the address bar, then try again.",
  "service-not-allowed": "Microphone access is blocked. Allow it from the icon in the address bar, then try again.",
  "audio-capture": "No microphone was found. Check that one is connected.",
  "no-speech": "Didn't catch anything. Tap the mic and try again.",
  network: "Voice input needs an internet connection. Check your connection and try again.",
  "language-not-supported": "This language isn't supported by your browser. Try another one.",
};

/**
 * Wraps the browser's speech recognition. Finished phrases are passed to
 * `onFinalText` (so the caller can append them to editable text); words still
 * being recognised are exposed as `interim` for live feedback.
 */
export function useSpeechRecognition({ lang, onFinalText }: { lang: string; onFinalText: (text: string) => void }) {
  // null while rendering on the server, so the first client render matches the HTML.
  const supported = useSyncExternalStore(noopSubscribe, () => getRecognitionCtor() !== null, () => null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinalText);

  useEffect(() => {
    onFinalRef.current = onFinalText;
  }, [onFinalText]);

  const stop = useCallback(() => recognitionRef.current?.stop(), []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor || recognitionRef.current) return;

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.interimResults = true;
    // Android Chrome repeats words in continuous mode, so there it stops after each pause.
    recognition.continuous = !/Android/i.test(navigator.userAgent);

    recognition.onstart = () => {
      setListening(true);
      setError(null);
    };
    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      if (finalText.trim()) onFinalRef.current(finalText.trim());
      setInterim(interimText.trim());
    };
    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      setError(ERROR_MESSAGES[event.error] ?? "Voice input stopped unexpectedly. Please try again.");
    };
    recognition.onend = () => {
      setListening(false);
      setInterim("");
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setError(null);
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setError("Couldn't start voice input. Please try again.");
    }
  }, [lang]);

  // Stop the microphone if the component goes away.
  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { supported, listening, interim, error, start, stop, clearError: () => setError(null) };
}
