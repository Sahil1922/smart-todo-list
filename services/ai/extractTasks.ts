import "server-only";

import type { ExtractedTask } from "@/types/ai";
import { AIError, generateJson } from "./gemini";
import { buildResponseSchema, buildSystemInstruction, buildUserPrompt } from "./prompt";
import { parseExtraction } from "./validate";

/**
 * Reusable entry point: messy text in, validated checklist items out.
 * Retries once if the model returns something that doesn't match the schema.
 */
export async function extractTasks(input: {
  text: string;
  today: string;
  categories: string[];
}): Promise<ExtractedTask[]> {
  const request = {
    systemInstruction: buildSystemInstruction(input.categories),
    prompt: buildUserPrompt(input.text, input.today),
    responseSchema: buildResponseSchema(input.categories),
  };

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const raw = await generateJson(request);
      const tasks = parseExtraction(raw, input);
      if (tasks) return tasks;
    } catch (error) {
      // Only a malformed response is worth retrying; quota, timeout and config errors are not.
      if (!(error instanceof AIError) || error.code !== "invalid_response" || attempt === 2) throw error;
    }
  }
  throw new AIError("invalid_response", "The AI returned an unexpected format. Please try again.");
}
