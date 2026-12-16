import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AIError, generateJson } from "./gemini";

const options = { systemInstruction: "s", prompt: "p", responseSchema: {} };

/** Fake Gemini: responds with the given statuses in order and records which model each call used. */
function mockGemini(statuses: number[]) {
  const models: string[] = [];
  const fetchMock = vi.fn(async (url: string) => {
    models.push(/models\/([^:]+):/.exec(url)![1]);
    const status = statuses[models.length - 1] ?? 500;
    const body =
      status === 200
        ? { candidates: [{ content: { parts: [{ text: '{"tasks":[]}' }] } }] }
        : { error: { code: status } };
    return new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  return models;
}

async function errorOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (e) {
    return e as AIError;
  }
  throw new Error("expected an error");
}

describe("generateJson model selection and retries", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("GEMINI_MODEL", "");
    vi.stubEnv("GEMINI_FALLBACK_MODEL", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("uses the pinned main model when it works", async () => {
    const models = mockGemini([200]);
    await expect(generateJson(options)).resolves.toEqual({ tasks: [] });
    expect(models).toEqual(["gemini-3.1-flash-lite"]);
  });

  it("switches to the fallback straight away if the main model is retired (404)", async () => {
    const models = mockGemini([404, 200]);
    await expect(generateJson(options)).resolves.toEqual({ tasks: [] });
    expect(models).toEqual(["gemini-3.1-flash-lite", "gemini-flash-lite-latest"]);
  });

  it("retries an overloaded main model, then uses the fallback for the last attempt", async () => {
    const models = mockGemini([503, 503, 200]);
    await expect(generateJson(options)).resolves.toEqual({ tasks: [] });
    expect(models).toEqual(["gemini-3.1-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"]);
  });

  it("reports overload, not a config error, when the fallback fails after an overload", async () => {
    mockGemini([503, 503, 404]);
    const error = await errorOf(generateJson(options));
    expect(error.code).toBe("upstream_error");
    expect(error.message).toContain("overloaded");
  });

  it("reports a config error when both models are missing", async () => {
    mockGemini([404, 404]);
    expect((await errorOf(generateJson(options))).code).toBe("not_configured");
  });

  it("does not retry quota (429) or bad-key (400) errors", async () => {
    let models = mockGemini([429]);
    expect((await errorOf(generateJson(options))).code).toBe("rate_limited");
    expect(models).toHaveLength(1);

    models = mockGemini([400]);
    expect((await errorOf(generateJson(options))).code).toBe("not_configured");
    expect(models).toHaveLength(1);
  });

  it("respects GEMINI_MODEL, and GEMINI_FALLBACK_MODEL=none", async () => {
    vi.stubEnv("GEMINI_MODEL", "my-model");
    vi.stubEnv("GEMINI_FALLBACK_MODEL", "none");
    const models = mockGemini([404]);
    expect((await errorOf(generateJson(options))).code).toBe("not_configured");
    expect(models).toEqual(["my-model"]);
  });

  it("fails clearly when no key is configured", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const models = mockGemini([200]);
    expect((await errorOf(generateJson(options))).code).toBe("not_configured");
    expect(models).toHaveLength(0);
  });
});
