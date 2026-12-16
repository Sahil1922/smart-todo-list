import type { ExtractedTask, ExtractRequest, ExtractResponse } from "@/types/ai";
import { localToday } from "@/utils/date";

export class ExtractionError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
  }
}

/** Browser-side call to our own API route. Only the typed text and category names are sent. */
export async function requestExtraction(
  text: string,
  customCategories: string[],
  signal?: AbortSignal,
): Promise<ExtractedTask[]> {
  const body: ExtractRequest = { text, today: localToday(), customCategories };

  let response: Response;
  try {
    response = await fetch("/api/extract-tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ExtractionError("You seem to be offline. Check your connection and try again.", "network");
  }

  const data = (await response.json().catch(() => null)) as ExtractResponse | null;
  if (!data) throw new ExtractionError("The server sent an unexpected response. Please try again.", "bad_response");
  if (!data.ok) throw new ExtractionError(data.error.message, data.error.code);
  return data.tasks;
}
