import type { CalendarEvent } from "@/lib/calendar";
import type { Area } from "./data";
import { leaveAt, mapsUrl, type Mode } from "./travel";

export interface Reminder {
  text: string;
  day: number;
  time?: string;
  url?: string;
}

/** Le scelte fatte per un evento del calendario. */
export interface Plan {
  area: Area;
  bring: string[];
  todos: { text: string; before: number }[];
  place: string;
  mode: Mode;
  minutes: number;
  margin: number;
  /** Modello: si attiva da solo sugli eventi con lo stesso nome. */
  auto?: boolean;
}

/** Proposta iniziale in base al titolo dell'evento. */
export function suggestPlan(event: CalendarEvent): Plan {
  const title = event.title.toLowerCase();
  const has = (...words: string[]) => words.some((w) => title.includes(w));
  const trip = has("viaggio", "volo", "vacanz", "gita");
  const interview = has("colloquio", "interview");
  const area: Area = trip ? "vacanze" : has("scuola", "picnic", "festa", "compleanno") ? "bambini" : interview ? "lavoro" : "progetti";
  const bring = has("picnic") ? ["Coperta", "Bicchieri", "Piatti"] : has("compleanno") ? ["Regalo"] : has("festa") ? ["Piatti", "Bicchieri"] : interview ? ["CV"] : [];
  const todos = trip
    ? [{ text: "Scegliere cosa vedere e fare", before: 21 }, { text: "Comprare i biglietti", before: 14 }]
    : interview
      ? [{ text: "Studiare l'azienda", before: 3 }, { text: "Preparare le risposte", before: 2 }]
      : [];
  return { area, bring, todos, place: event.place ?? "", mode: "driving", minutes: 20, margin: 10 };
}

/** `day` è il giorno dell'evento, contato da oggi. */
export function planReminders(event: CalendarEvent, day: number, plan: Plan): Reminder[] {
  const before = (n: number) => Math.max(0, day - n);
  const list = plan.bring.join(", ").toLowerCase();
  const reminders: Reminder[] = plan.todos.map((t) => ({ text: t.text, day: before(t.before) }));
  if (list) {
    if (day > 1) reminders.push({ text: `Controllare di avere: ${list}`, day: before(3) });
    reminders.push({ text: `Preparare: ${list}`, day: before(1) });
  } else if (day > 0) {
    reminders.push({ text: `Domani: ${event.title}`, day: day - 1 });
  }
  if (event.time && plan.place.trim()) {
    const leave = leaveAt(event.time, plan.minutes + plan.margin);
    reminders.push({ text: `Uscire per: ${event.title}`, day: Math.max(0, day + leave.dayShift), time: leave.time, url: mapsUrl(plan.place, plan.mode) });
  } else if (event.time) {
    const soon = leaveAt(event.time, 30);
    reminders.push({ text: `Alle ${event.time}: ${event.title}`, day: Math.max(0, day + soon.dayShift), time: soon.time });
  }
  return reminders;
}
