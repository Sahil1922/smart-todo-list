import { describe, expect, it } from "vitest";
import { cleanWhatsAppChat } from "./whatsapp";

describe("cleanWhatsAppChat", () => {
  it("returns null for normal text", () => {
    expect(cleanWhatsAppChat("buy milk and call mom")).toBeNull();
    expect(cleanWhatsAppChat("")).toBeNull();
    expect(cleanWhatsAppChat("meeting at 9:41 am tomorrow")).toBeNull();
  });

  it("cleans an Android export", () => {
    const chat = [
      "16/12/26, 9:40 am - Messages and calls are end-to-end encrypted. No one outside of this chat can read them.",
      "16/12/26, 9:41 am - Rahul: bro can you bring the charger tomorrow?",
      "16/12/26, 9:42 am - Rahul: <Media omitted>",
      "16/12/26, 9:43 am - Rahul: and print the report",
      "for sir",
      "16/12/26, 9:45 am - Me: ok",
    ].join("\n");
    expect(cleanWhatsAppChat(chat)).toEqual({
      text: "--- Messages from 2026-12-16 ---\nRahul: bro can you bring the charger tomorrow?\nRahul: and print the report\nfor sir\nMe: ok",
      messages: 3,
      removed: 2,
      senders: ["Rahul", "Me"],
      truncatedFrom: null,
    });
  });

  it("cleans an iPhone export with invisible characters and edited marks", () => {
    const chat =
      "‎[15/12/26, 9:41:05 PM] Priya: submit the form by friday <This message was edited>\n" +
      "[16/12/26, 8:00:00 AM] Priya: ‎image omitted\n" +
      "[16/12/26, 8:01:10 AM] Priya: also call the bank";
    const result = cleanWhatsAppChat(chat)!;
    expect(result.text).toBe(
      "--- Messages from 2026-12-15 ---\nPriya: submit the form by friday\n--- Messages from 2026-12-16 ---\nPriya: also call the bank",
    );
    expect(result.removed).toBe(1);
  });

  it("cleans text copied from WhatsApp Web", () => {
    const chat = "[9:41 am, 16/12/2026] Rahul: bring the charger\n[9:42 am, 16/12/2026] Rahul: thanks";
    expect(cleanWhatsAppChat(chat)!.text).toBe(
      "--- Messages from 2026-12-16 ---\nRahul: bring the charger\nRahul: thanks",
    );
  });

  it("detects month-first dates (US phones)", () => {
    const chat = "12/16/26, 9:41 PM - Sam: pay rent\n12/17/26, 8:00 AM - Sam: and water bill";
    expect(cleanWhatsAppChat(chat)!.text).toContain("--- Messages from 2026-12-16 ---");
  });

  it("drops system lines without a sender", () => {
    const chat = "16/12/26, 9:41 am - Rahul added you\n16/12/26, 9:42 am - Rahul: welcome";
    expect(cleanWhatsAppChat(chat)).toMatchObject({ messages: 1, removed: 1, senders: ["Rahul"] });
  });

  it("keeps the most recent messages when the chat is too long", () => {
    const chat = Array.from({ length: 100 }, (_, i) => `16/12/26, 9:${String(i % 60).padStart(2, "0")} am - Rahul: message number ${i}`).join("\n");
    const result = cleanWhatsAppChat(chat, 300)!;
    expect(result.text.length).toBeLessThanOrEqual(300);
    expect(result.truncatedFrom).toBe(100);
    expect(result.text).toContain("message number 99");
    expect(result.text).not.toContain("message number 0\n");
    expect(result.text.startsWith("--- Messages from 2026-12-16 ---")).toBe(true);
  });
});
