import type { CalendarEvent } from "@/lib/calendar";
import { READY_LISTS, type Area } from "./data";
import { t } from "./i18n";
import { PROPOSALS, THINGS } from "./translate";
import { leaveAt, mapsUrl, momentFor, type Anchors, type Mode, type When } from "./travel";

export interface Reminder {
  /** Identifica il promemoria anche se il testo viene cambiato. */
  key: string;
  text: string;
  day: number;
  time?: string;
  url?: string;
  when?: When;
  early?: number;
}

/** Le scelte fatte per un evento del calendario. */
export interface Plan {
  area: Area;
  bring: string[];
  todos: { text: string; before: number; time?: string; when?: When; early?: number }[];
  place: string;
  mode: Mode;
  minutes: number;
  margin: number;
  /** Solo nei modelli: si attiva da solo sugli eventi con lo stesso nome. */
  auto?: boolean;
  /** Dati di prima che i modelli avessero un elenco a parte. */
  template?: boolean;
  /** Evento a distanza: niente percorso. */
  online?: boolean;
  /** Promemoria cambiati o eliminati a mano. */
  /** `when: "at"` vuol dire giorno e ora precisi, anche se il passo seguiva l'evento. */
  changes?: Record<string, { text?: string; before?: number; time?: string; when?: When | "at"; early?: number; off?: boolean }>;
}

const REMOTE = /\b(online|on-line|videochiamata|video ?call|call|chiamata|telefonata|webinar|zoom|teams)\b|meet\.google|google meet/i;

/** Un link come luogo è un evento a distanza, tranne i link a una mappa. */
const WEB_LINK = /^\s*https?:\/\/(?!\S*(?:maps\.|\/maps|goo\.gl))/i;

/** Si capisce dal titolo, dal luogo o dal link di videochiamata. */
export const looksOnline = (event: CalendarEvent) =>
  REMOTE.test(`${event.title} ${event.place ?? ""}`) || WEB_LINK.test(event.place ?? "") || (!event.place && (Boolean(event.video) || /zoom\.us|teams\.microsoft|meet\.google/i.test(event.description ?? "")));

/** Copia un modello su un evento, tenendo il suo luogo e il suo essere online. */
export const applyTemplate = (plan: Plan, template: Plan): Plan => ({
  ...plan,
  area: template.area,
  bring: [...template.bring],
  todos: template.todos.map((t) => ({ ...t })),
  mode: template.mode,
  minutes: template.minutes,
  margin: template.margin,
  changes: template.changes && { ...template.changes },
  online: Boolean(template.online || plan.online),
  place: plan.place || template.place,
});

/** Proposta iniziale in base al titolo dell'evento. */
export function suggestPlan(event: CalendarEvent): Plan {
  const title = event.title.toLowerCase();
  const has = (...words: string[]) => words.some((w) => title.includes(w));
  const trip = has("viaggio", "volo", "vacanz", "gita", "trip", "flight", "holiday");
  const interview = has("colloquio", "interview");
  const area: Area = trip ? "vacanze" : has("scuola", "picnic", "festa", "compleanno", "school", "party", "birthday") ? "bambini" : interview ? "lavoro" : "progetti";
  const [blanket, cups, plates, present] = THINGS.map(([it, en]) => t(it, en));
  const [see, tickets, company, answers] = PROPOSALS.map(([it, en]) => t(it, en));
  const bring = has("picnic") ? [blanket, cups, plates] : has("compleanno", "birthday") ? [present] : has("festa", "party") ? [plates, cups] : interview ? ["CV"] : [];
  const todos = trip
    ? [{ text: see, before: 21 }, { text: tickets, before: 14 }]
    : interview
      ? [{ text: company, before: 3 }, { text: answers, before: 2 }]
      : [];
  return { area, bring, todos, place: event.place ?? "", mode: "driving", minutes: 20, margin: 10, online: looksOnline(event) };
}

/** I momenti dell'evento a cui si può agganciare un promemoria. */
export function anchorsOf(event: CalendarEvent, day: number, plan: Plan): Anchors {
  const anchors: Anchors = { event: { day: Math.max(0, day), time: event.time } };
  // Vale anche senza un luogo: contano i minuti di strada e il margine.
  if (event.time && !plan.online) {
    const leave = leaveAt(event.time, plan.minutes + plan.margin);
    anchors.leave = { day: Math.max(0, day + leave.dayShift), time: leave.time };
  }
  return anchors;
}

/** `day` è il giorno dell'evento, contato da oggi. */
export function planReminders(event: CalendarEvent, day: number, plan: Plan): Reminder[] {
  const before = (n: number) => Math.max(0, day - n);
  const list = plan.bring.join(", ").toLowerCase();
  const reminders: Reminder[] = plan.todos.map((t) => ({
    key: `todo:${t.text}`,
    text: t.text,
    day: before(t.before),
    ...(t.time ? { time: t.time } : {}),
    ...(t.when ? { when: t.when } : {}),
    ...(t.early ? { early: t.early } : {}),
  }));
  const anchors = anchorsOf(event, day, plan);
  if (list) {
    if (day > 1) reminders.push({ key: "check", text: `${t("Controllare di avere", "Check you have")}: ${list}`, day: before(3) });
    reminders.push({ key: "prepare", text: `${t("Preparare", "Get ready")}: ${list}`, day: before(1) });
  } else if (day > 0) {
    reminders.push({ key: "tomorrow", text: `${t("Domani", "Tomorrow")}: ${event.title}`, day: day - 1 });
  }
  if (event.time && plan.place.trim() && !plan.online) {
    const leave = leaveAt(event.time, plan.minutes + plan.margin);
    reminders.push({ key: "leave", text: `${t("Uscire per", "Leave for")}: ${event.title}`, day: Math.max(0, day + leave.dayShift), time: leave.time, url: mapsUrl(plan.place, plan.mode) });
  } else if (event.time) {
    const soon = leaveAt(event.time, 30);
    reminders.push({ key: "soon", text: `${t("Alle", "At")} ${event.time}: ${event.title}`, day: Math.max(0, day + soon.dayShift), time: soon.time });
  }
  return reminders.flatMap((r) => {
    const change = plan.changes?.[r.key];
    if (change?.off) return [];
    const next: Reminder = !change ? r : {
      ...r,
      text: change.text ?? r.text,
      day: change.before === undefined ? r.day : before(change.before),
      time: change.time ?? r.time,
    };
    const when = change?.when ?? next.when;
    if (!when || when === "at") {
      delete next.when;
      delete next.early;
      return [next];
    }
    // Se non c'è più un'ora di uscita, vale l'ora dell'evento.
    const early = change?.when ? change.early : next.early;
    return [{ ...next, ...momentFor(anchors, when, early), when, early }];
  });
}

/** I modelli salvati quando stavano insieme alle scelte dei singoli eventi. */
export const oldTemplates = (plans: Record<string, Plan>): Record<string, Plan> =>
  Object.fromEntries(Object.entries(plans).filter(([, p]) => p.template || p.auto));

/**
 * Un modello con tutto ciò che si vede sull'evento, comprese le modifiche e le
 * eliminazioni fatte direttamente sui promemoria.
 */
export function templateFrom(
  plan: Plan,
  day: number,
  reminders: Reminder[],
  tasks: { key?: string; text: string; day: number; time?: string; when?: When; early?: number; edited?: boolean }[],
  removed: string[],
): Plan {
  const changes: NonNullable<Plan["changes"]> = { ...plan.changes };
  for (const key of removed) changes[key] = { ...changes[key], off: true };
  for (const task of tasks) {
    if (!task.key || !task.edited) continue;
    const shown = reminders.find((r) => r.key === task.key);
    changes[task.key] = {
      ...changes[task.key],
      ...(task.text !== shown?.text ? { text: task.text } : {}),
      ...(task.when
        ? { when: task.when, early: task.early }
        : {
            ...(task.day !== shown?.day ? { before: day - task.day } : {}),
            ...(task.time && task.time !== shown?.time ? { time: task.time } : {}),
            ...(shown?.when ? { when: "at" as const, before: day - task.day, time: task.time } : {}),
          }),
    };
  }
  return {
    ...plan,
    bring: [...plan.bring],
    todos: plan.todos.map((t) => ({ ...t })),
    changes,
    auto: false,
    template: true,
  };
}

/** Le liste già pronte come modelli, senza toccare quelli che hai già con lo stesso nome. */
export function withReadyLists(plans: Record<string, Plan>): Record<string, Plan> {
  const ready = READY_LISTS.map((list): [string, Plan] => [
    list.name.toLowerCase(),
    { area: list.area, bring: [], todos: list.steps, place: "", mode: "driving", minutes: 20, margin: 10, template: true },
  ]);
  return { ...Object.fromEntries(ready), ...plans };
}
