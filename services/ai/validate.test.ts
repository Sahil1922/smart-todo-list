import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/lib/rate-limit";
import { buildUserPrompt, weekdayOf } from "./prompt";
import { mentionsDateOrTime, parseExtraction, validateExtractRequest } from "./validate";

const CATEGORIES = ["Personal", "Study", "Work", "Shopping", "Projects", "Gym"];
const TODAY = "2026-12-16";
const ctx = (text: string) => ({ categories: CATEGORIES, text, today: TODAY });

const task = (overrides: Record<string, unknown> = {}) => ({
  title: "Buy groceries",
  description: null,
  category: "Shopping",
  priority: "medium",
  due_date: null,
  due_time: null,
  ...overrides,
});

describe("validateExtractRequest", () => {
  it("accepts a normal request and merges custom categories", () => {
    const r = validateExtractRequest({ text: "  buy milk  ", today: TODAY, customCategories: ["Gym", "study", " Travel "] });
    expect(r).toEqual({
      ok: true,
      value: { text: "buy milk", today: TODAY, categories: ["Personal", "Study", "Work", "Shopping", "Projects", "Gym", "Travel"] },
    });
  });

  it.each([
    [null, "Request body"],
    [{ text: "   ", today: TODAY }, "enter some text"],
    [{ text: "x".repeat(5001), today: TODAY }, "too long"],
    [{ text: "hi", today: "16/12/2026" }, "date"],
    [{ text: "hi", today: TODAY, customCategories: "Gym" }, "categories"],
    [{ text: "hi", today: TODAY, customCategories: [42] }, "categories"],
  ])("rejects %j", (body, message) => {
    const r = validateExtractRequest(body);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain(message);
  });
});

describe("parseExtraction", () => {
  it("returns null for an unusable shape", () => {
    expect(parseExtraction(null, ctx("x"))).toBeNull();
    expect(parseExtraction({ items: [] }, ctx("x"))).toBeNull();
  });

  it("cleans titles, drops bad items and removes duplicates", () => {
    const tasks = parseExtraction(
      {
        tasks: [
          task({ title: "  Buy   groceries. " }),
          task({ title: "buy groceries!" }),
          task({ title: "" }),
          { nope: true },
          "string",
          task({ title: "Call mom", category: "Family", priority: "urgent" }),
        ],
      },
      ctx("buy groceries and call mom"),
    )!;
    expect(tasks.map((t) => t.title)).toEqual(["Buy groceries", "Call mom"]);
    expect(tasks[1]).toMatchObject({ category: "Personal", priority: "medium" });
  });

  it("matches categories case-insensitively, including custom ones", () => {
    const [t] = parseExtraction({ tasks: [task({ category: "gym" })] }, ctx("go to gym"))!;
    expect(t.category).toBe("Gym");
  });

  it("never keeps a deadline when the text mentions no date or time", () => {
    const [t] = parseExtraction(
      { tasks: [task({ due_date: "2026-12-18", due_time: "18:00" })] },
      ctx("buy groceries and maybe decide on dinner"),
    )!;
    expect([t.dueDate, t.dueTime]).toEqual([null, null]);
  });

  it("keeps a valid deadline when the text mentions one", () => {
    const [t] = parseExtraction(
      { tasks: [task({ due_date: "2026-12-18", due_time: "18:00" })] },
      ctx("submit the report by Friday at 6pm"),
    )!;
    expect([t.dueDate, t.dueTime]).toEqual(["2026-12-18", "18:00"]);
  });

  it("doesn't treat WhatsApp date separators as a mentioned deadline", () => {
    const deadline = { tasks: [task({ due_date: "2026-12-18" })] };
    const quiet = "--- Messages from 2026-12-16 ---\nRahul: bring the charger";
    expect(parseExtraction(deadline, ctx(quiet))![0].dueDate).toBeNull();
    const withDate = "--- Messages from 2026-12-16 ---\nRahul: bring the charger on friday";
    expect(parseExtraction(deadline, ctx(withDate))![0].dueDate).toBe("2026-12-18");
  });

  it("drops invalid or past dates, and a time without a date", () => {
    const text = "do it tomorrow at 25:99";
    const tasks = parseExtraction(
      {
        tasks: [
          task({ title: "A", due_date: "2026-02-30", due_time: "10:00" }),
          task({ title: "B", due_date: "2026-12-01" }),
          task({ title: "C", due_date: "2026-12-17", due_time: "25:99" }),
          task({ title: "D", due_date: null, due_time: "10:00" }),
        ],
      },
      ctx(text),
    )!;
    expect(tasks.map((t) => [t.title, t.dueDate, t.dueTime])).toEqual([
      ["A", null, null],
      ["B", null, null],
      ["C", "2026-12-17", null],
      ["D", null, null],
    ]);
  });

  it("drops a description that just repeats the title", () => {
    const [t] = parseExtraction({ tasks: [task({ description: "buy groceries" })] }, ctx("buy groceries"))!;
    expect(t.description).toBeNull();
  });

  it("caps the number of tasks", () => {
    const many = Array.from({ length: 50 }, (_, i) => task({ title: `Task ${i}` }));
    expect(parseExtraction({ tasks: many }, ctx("lots"))!).toHaveLength(30);
  });
});

describe("mentionsDateOrTime", () => {
  it.each([
    "finish it by friday",
    "call him tomorrow",
    "meeting at 6pm",
    "pay rent on the 5th",
    "dentist on 20/12",
    "kal tak bhejna",
    "submit next week",
    "gym tonight",
  ])("detects %s", (text) => expect(mentionsDateOrTime(text)).toBe(true));

  it.each(["buy milk and eggs", "maybe decide later", "call Tom", "go by bus"])("ignores %s", (text) =>
    expect(mentionsDateOrTime(text)).toBe(false),
  );
});

describe("prompt helpers", () => {
  it("names the weekday independent of server timezone", () => {
    expect(weekdayOf("2026-12-16")).toBe("Wednesday");
    expect(weekdayOf("2027-01-01")).toBe("Friday");
  });

  it("includes the current date in the user prompt", () => {
    expect(buildUserPrompt("hello", TODAY)).toContain("Current date: 2026-12-16 (Wednesday)");
  });
});

describe("createRateLimiter", () => {
  it("allows up to the limit per window, then reports when to retry", () => {
    const check = createRateLimiter({ limit: 2, windowMs: 60_000 });
    expect(check("ip", 0).allowed).toBe(true);
    expect(check("ip", 1_000).allowed).toBe(true);
    expect(check("ip", 2_000)).toEqual({ allowed: false, retryAfterSeconds: 58 });
    expect(check("other", 2_000).allowed).toBe(true);
    expect(check("ip", 60_001).allowed).toBe(true);
  });

  it("forgets the oldest keys beyond maxKeys", () => {
    const check = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 2 });
    check("a", 0);
    check("b", 0);
    check("c", 0); // evicts "a"
    expect(check("a", 1).allowed).toBe(true);
  });
});
