import { createRateLimiter } from "@/lib/rate-limit";
import { AIError } from "@/services/ai/gemini";
import { extractTasks } from "@/services/ai/extractTasks";
import { validateExtractRequest } from "@/services/ai/validate";
import type { ExtractErrorCode, ExtractResponse } from "@/types/ai";

/** Text (5,000 chars) plus categories fits well within this. */
const MAX_BODY_BYTES = 32_000;

const perVisitor = createRateLimiter({ limit: 10, windowMs: 60_000 });
/** Overall cap so one server can't burn through the whole free Gemini quota. */
const overall = createRateLimiter({ limit: 60, windowMs: 60_000, maxKeys: 1 });

const STATUS: Record<ExtractErrorCode, number> = {
  invalid_request: 400,
  rate_limited: 429,
  not_configured: 503,
  timeout: 504,
  upstream_error: 502,
  invalid_response: 502,
};

function fail(code: ExtractErrorCode, message: string, headers?: HeadersInit) {
  const body: ExtractResponse = { ok: false, error: { code, message } };
  return Response.json(body, { status: STATUS[code], headers });
}

function clientKey(request: Request): string {
  const h = request.headers;
  return (
    h.get("cf-connecting-ip") ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/**
 * Only accept browser requests from this site, so other websites can't use
 * this endpoint as a free Gemini proxy. (Non-browser clients can still call
 * it; the rate limits cover them.)
 */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host || new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail("invalid_request", "Cross-site requests are not allowed.");

  const now = Date.now();
  const limit = perVisitor(clientKey(request), now);
  const global = limit.allowed ? overall("all", now) : limit;
  if (!limit.allowed || !global.allowed) {
    const wait = Math.max(limit.retryAfterSeconds, global.retryAfterSeconds);
    return fail("rate_limited", `Too many requests. Please wait ${wait} seconds and try again.`, {
      "Retry-After": String(wait),
    });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return fail("invalid_request", "Request is too large.");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("invalid_request", "Request body must be valid JSON.");
  }

  const check = validateExtractRequest(body);
  if (!check.ok) return fail("invalid_request", check.message);

  try {
    const tasks = await extractTasks(check.value);
    const response: ExtractResponse = { ok: true, tasks };
    return Response.json(response);
  } catch (error) {
    if (error instanceof AIError) return fail(error.code, error.message);
    console.error("[extract-tasks] unexpected error", error);
    return fail("upstream_error", "Something went wrong. Please try again.");
  }
}
