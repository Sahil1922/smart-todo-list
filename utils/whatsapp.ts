/**
 * Cleans copied WhatsApp chats before they're sent to the AI: removes
 * timestamps and system lines (media omitted, deleted messages, encryption
 * notices…), joins multi-line messages, and keeps "Sender: message" lines.
 *
 * The date each message was sent is kept as a separator line, so the AI can
 * resolve "tomorrow" relative to when the message was written, not today.
 *
 * Supported formats:
 *   Android export:  16/12/26, 9:41 am - Rahul: message
 *   iPhone export:   [16/12/26, 9:41:05 AM] Rahul: message
 *   WhatsApp Web:    [9:41 am, 16/12/2026] Rahul: message
 */

export interface CleanedChat {
  text: string;
  /** Messages kept in `text`. */
  messages: number;
  /** System lines, media placeholders and deleted messages that were dropped. */
  removed: number;
  senders: string[];
  /** Set when the chat was too long and only the most recent messages were kept. */
  truncatedFrom: number | null;
}

/** Separator line format. The server strips these before its "was a date mentioned?" check. */
export const CHAT_DATE_LINE = /^--- Messages from (\d{4}-\d{2}-\d{2}) ---$/gm;
const dateLine = (iso: string) => `--- Messages from ${iso} ---`;

const TIME = String.raw`(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([ap])\.?\s?m\.?)?`;
const DATE = String.raw`(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})`;

const FORMATS: { re: RegExp; order: "date-time" | "time-date" }[] = [
  { re: new RegExp(String.raw`^${DATE},?\s+${TIME}\s+-\s+(.*)$`, "i"), order: "date-time" }, // Android
  { re: new RegExp(String.raw`^\[${DATE},?\s+${TIME}\]\s*(.*)$`, "i"), order: "date-time" }, // iPhone
  { re: new RegExp(String.raw`^\[${TIME},\s*${DATE}\]\s*(.*)$`, "i"), order: "time-date" }, // WhatsApp Web
];

const SYSTEM_BODIES = [
  /^<?media omitted>?$/i,
  /^(image|video|audio|sticker|gif|document|contact card) omitted$/i,
  /^this message was deleted$/i,
  /^you deleted this message$/i,
  /^missed (voice|video) call/i,
  /^waiting for this message/i,
  /^null$/i,
  /^<attached: .*>$/i,
];
const EDITED_SUFFIX = /\s*<this message was edited>$/i;

interface RawMessage {
  a: number; // first date number
  b: number; // second date number
  year: number;
  sender: string | null;
  body: string;
}

/** Removes WhatsApp's invisible direction marks and odd spaces. */
function normalize(text: string): string {
  return text
    .replace(/[‎‏‪-‮⁦-⁩﻿]/g, "")
    .replace(/[   ]/g, " ")
    .replace(/\r\n?/g, "\n");
}

function matchLine(line: string): Omit<RawMessage, "sender" | "body"> & { rest: string } | null {
  for (const { re, order } of FORMATS) {
    const m = re.exec(line);
    if (!m) continue;
    const [d1, d2, y] = order === "date-time" ? [m[1], m[2], m[3]] : [m[4], m[5], m[6]];
    const year = Number(y) < 100 ? 2000 + Number(y) : Number(y);
    return { a: Number(d1), b: Number(d2), year, rest: m[7] };
  }
  return null;
}

function splitSender(rest: string): { sender: string | null; body: string } {
  // "Name: message". System lines ("Rahul added you") have no colon separator.
  const idx = rest.indexOf(": ");
  if (idx <= 0 || idx > 60) return { sender: null, body: rest };
  return { sender: rest.slice(0, idx).trim(), body: rest.slice(idx + 2) };
}

/** Returns null when the text doesn't look like a WhatsApp chat. */
export function cleanWhatsAppChat(input: string, maxLength = Infinity): CleanedChat | null {
  const lines = normalize(input).split("\n");
  const firstLine = lines.find((l) => l.trim() !== "");
  if (!firstLine || !matchLine(firstLine.trim())) return null;

  const raw: RawMessage[] = [];
  for (const line of lines) {
    const match = matchLine(line.trim());
    if (match) {
      const { sender, body } = splitSender(match.rest);
      raw.push({ a: match.a, b: match.b, year: match.year, sender, body: body.trim() });
    } else if (raw.length > 0 && line.trim() !== "") {
      // A continuation of a multi-line message.
      raw[raw.length - 1].body += `\n${line.trim()}`;
    }
  }

  // Day-first (India, UK…) unless the numbers prove month-first.
  const dayFirst = raw.some((m) => m.a > 12) || !raw.some((m) => m.b > 12);

  let removed = 0;
  const kept: { date: string | null; line: string; sender: string }[] = [];
  for (const m of raw) {
    const body = m.body.replace(EDITED_SUFFIX, "").trim();
    if (!m.sender || !body || SYSTEM_BODIES.some((re) => re.test(body))) {
      removed++;
      continue;
    }
    const [day, month] = dayFirst ? [m.a, m.b] : [m.b, m.a];
    kept.push({ date: isoDate(m.year, month, day), line: `${m.sender}: ${body}`, sender: m.sender });
  }

  // Too long? Keep the most recent messages: they usually hold the current plans.
  const total = kept.length;
  let start = 0;
  while (start < kept.length - 1 && render(kept.slice(start)).length > maxLength) start++;
  const visible = kept.slice(start);

  return {
    text: render(visible).slice(-maxLength),
    messages: visible.length,
    removed,
    senders: [...new Set(visible.map((k) => k.sender))],
    truncatedFrom: start > 0 ? total : null,
  };
}

function render(messages: { date: string | null; line: string }[]): string {
  const out: string[] = [];
  let lastDate: string | null = null;
  for (const m of messages) {
    if (m.date && m.date !== lastDate) {
      out.push(dateLine(m.date));
      lastDate = m.date;
    }
    out.push(m.line);
  }
  return out.join("\n");
}

function isoDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000 || year > 2100) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}
