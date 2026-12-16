import "server-only";

import type { ExtractErrorCode } from "@/types/ai";

/**
 * Minimal Gemini REST client. Uses plain fetch (no SDK) so it runs anywhere,
 * including Cloudflare Workers. The API key is read from the server
 * environment and sent only in a request header, never in the URL.
 */

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
/**
 * Main model: pinned Flash-Lite. In testing it answered in 1–3 s and was never
 * overloaded, while the auto-updating aliases often returned 503. Pinned names
 * are retired eventually, so a 404 falls through to the fallback below.
 * Override with GEMINI_MODEL.
 */
const DEFAULT_MODEL = "gemini-3.1-flash-lite";
/**
 * Fallback: auto-updating alias for the newest Flash-Lite. Used for the last
 * attempt when the main model is overloaded, or straight away if the main model
 * no longer exists. Override with GEMINI_FALLBACK_MODEL, or "none" to disable.
 */
const DEFAULT_FALLBACK_MODEL = "gemini-flash-lite-latest";
const TIMEOUT_MS = 25_000;
/** Waits before retrying a temporarily failing request (two retries). */
const RETRY_DELAYS_MS = [800, 2000];
const RETRYABLE_STATUS = new Set([500, 502, 503, 504]);

/** Keeps only characters valid in a model name, so env values can't alter the URL. */
function cleanModel(value: string | undefined): string {
  return (value ?? "").trim().replace(/[^a-zA-Z0-9.\-_]/g, "");
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, { once: true });
  });
}

export class AIError extends Error {
  constructor(
    public readonly code: ExtractErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AIError";
  }
}

interface GenerateOptions {
  systemInstruction: string;
  prompt: string;
  responseSchema: object;
}

/** Calls Gemini and returns the parsed JSON object it produced. */
export async function generateJson({ systemInstruction, prompt, responseSchema }: GenerateOptions): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new AIError("not_configured", "AI isn't set up on this server yet.");

  const model = cleanModel(process.env.GEMINI_MODEL) || DEFAULT_MODEL;
  const fallbackSetting = process.env.GEMINI_FALLBACK_MODEL?.trim();
  const fallback = fallbackSetting === "none" ? model : cleanModel(fallbackSetting) || DEFAULT_FALLBACK_MODEL;

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema,
    },
  });
  // One deadline for all attempts, so retries can't make the user wait forever.
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  let response: Response | null = null;
  let current = model;
  let mainRetired = false;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      response = await fetch(`${API_BASE}/${current}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body,
        signal,
      });
    } catch (error) {
      if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
        throw new AIError("timeout", "The AI took too long to respond. Please try again.");
      }
      throw new AIError("upstream_error", "Couldn't reach the AI service. Check your connection and try again.");
    }
    if (response.ok) break;

    // Log status only: the body can echo request details.
    console.error(`[gemini] ${current} responded ${response.status} (attempt ${attempt + 1})`);

    // Main model retired or renamed: switch to the fallback right away.
    if (response.status === 404 && current === model && fallback !== model) {
      mainRetired = true;
      current = fallback;
      continue;
    }

    // 500/503 from Gemini usually mean "overloaded, try again": wait briefly and retry,
    // using the fallback model (separate capacity) for the final attempt.
    if (!RETRYABLE_STATUS.has(response.status) || attempt === RETRY_DELAYS_MS.length) break;
    await sleep(RETRY_DELAYS_MS[attempt], signal).catch(() => {
      throw new AIError("timeout", "The AI took too long to respond. Please try again.");
    });
    if (attempt + 1 === RETRY_DELAYS_MS.length) current = fallback;
  }

  if (!response) throw new AIError("upstream_error", "The AI service had a problem. Please try again.");
  if (!response.ok) {
    const status = response.status;
    if (status === 429) {
      throw new AIError("rate_limited", "The AI is busy (free quota reached). Please wait a minute and try again.");
    }
    // If the main model was overloaded and the fallback then failed for any reason,
    // the real cause is the overload.
    const onFallback = current !== model;
    if (RETRYABLE_STATUS.has(status) || (onFallback && !mainRetired)) {
      throw new AIError("upstream_error", "The AI is overloaded right now. Please try again in a moment.");
    }
    if (status === 400 || status === 401 || status === 403 || status === 404) {
      throw new AIError("not_configured", "The AI service rejected the request. Check the API key and model name.");
    }
    throw new AIError("upstream_error", "The AI service had a problem. Please try again.");
  }

  const data = (await response.json().catch(() => null)) as GeminiResponse | null;
  const candidate = data?.candidates?.[0];
  const text = candidate?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";

  if (!text) {
    const blocked = data?.promptFeedback?.blockReason || candidate?.finishReason === "SAFETY";
    throw new AIError(
      "invalid_response",
      blocked ? "The AI declined to process this text." : "The AI returned an empty response. Please try again.",
    );
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new AIError("invalid_response", "The AI returned an unexpected format. Please try again.");
  }
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
}
