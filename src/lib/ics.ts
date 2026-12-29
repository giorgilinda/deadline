/** Esportazione in formato iCalendar (RFC 5545), eventi di un giorno intero. */
import { addDays, type Deadline } from "./deadline";

const escapeText = (value: string): string =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

/** Righe di massimo 75 byte UTF-8, continuate con uno spazio. */
const fold = (line: string): string => {
  const bytes = (s: string) => encodeURIComponent(s).replace(/%../g, "x").length;
  const out: string[] = [];
  let current = "";
  for (const char of line) {
    if (bytes(current + char) > 75) {
      out.push(current);
      current = " ";
    }
    current += char;
  }
  out.push(current);
  return out.join("\r\n");
};

const compact = (iso: string): string => iso.replace(/-/g, "");

export const toICS = (deadline: Deadline, now: Date = new Date()): string => {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const event = (uid: string, date: string, summary: string) => [
    "BEGIN:VEVENT",
    `UID:${uid}@deadline`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(date)}`,
    `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
    `SUMMARY:${escapeText(summary)}`,
    "END:VEVENT",
  ];

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//deadline//v0//IT",
    "CALSCALE:GREGORIAN",
    ...deadline.steps.flatMap((s) =>
      event(s.id, s.date, `${s.text} (${deadline.title})`)
    ),
    ...event(deadline.id, deadline.due, `Scadenza: ${deadline.title}`),
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n")
    .concat("\r\n");
};
