/**
 * Creates a unique id. Call it only in event handlers, never during render:
 * Next.js prerendering rejects random values produced while rendering.
 */
export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback for non-secure contexts (e.g. opening the dev server over a LAN IP).
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
