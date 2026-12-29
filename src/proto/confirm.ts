import type { Area, Due, Task } from "./data";
import type { Reminder } from "./plan";
import { momentFor, type Anchors } from "./travel";

export interface Confirmation {
  group: string;
  area: Area;
  day: number;
  reminders: Reminder[];
  /** Per spostare anche i passi modificati che seguono l'evento. */
  anchors?: Anchors;
}

/**
 * Attiva (o riattiva) i promemoria di eventi del calendario. Restano i passi aggiunti a mano,
 * quelli modificati e le spunte; quelli eliminati non tornano.
 */
export function confirmGroups(tasks: Task[], dues: Due[], list: Confirmation[]) {
  for (const { group, area, day, reminders, anchors } of list) {
    const removed = dues.find((d) => d.group === group)?.removed ?? [];
    const old = tasks.filter((t) => t.group === group);
    const done = new Set(old.filter((t) => t.done).flatMap((t) => [t.text, t.key]));
    // I passi aggiunti a mano hanno l'orario nell'id.
    const kept = old
      .filter((t) => t.edited || (!t.key && /-\d{13}$/.test(t.id)))
      .map((t) => (t.when && anchors ? { ...t, ...momentFor(anchors, t.when, t.early) } : t));
    const keptKeys = new Set(kept.map((t) => t.key));
    dues = [...dues.filter((d) => d.group !== group), { group, area, day, ...(removed.length ? { removed } : {}) }];
    tasks = [
      ...tasks.filter((t) => t.group !== group),
      ...kept,
      ...reminders
        .filter((r) => !removed.includes(r.key) && !keptKeys.has(r.key))
        .map((r) => ({ ...r, id: `${group}-${r.text}`, area, group, done: done.has(r.key) || done.has(r.text) })),
    ];
  }
  return { tasks, dues };
}

const isAlert = (key?: string) => key === "leave" || key === "soon";

/**
 * Riallinea gli avvisi "Uscire per…" e "Alle…" all'orario che l'evento ha adesso, senza
 * toccare il resto. Restituisce `null` se sono già giusti. Quelli modificati a mano restano.
 */
export function syncAlerts(tasks: Task[], { group, area, reminders }: Confirmation, removed: string[] = []): Task[] | null {
  const own = tasks.filter((t) => t.group === group && isAlert(t.key));
  const current = own.filter((t) => !t.edited);
  const wanted = reminders.filter((r) => isAlert(r.key) && !removed.includes(r.key) && !own.some((t) => t.edited && t.key === r.key));
  const same =
    current.length === wanted.length &&
    wanted.every((r) =>
      // Un avviso di ieri non diventa di oggi.
      current.some((t) => t.key === r.key && (t.day === r.day || (t.day < 0 && r.day === 0)) && t.time === r.time && t.url === r.url),
    );
  if (same) return null;
  return [
    ...tasks.filter((t) => !current.includes(t)),
    ...wanted.map((r) => ({ ...r, id: `${group}-${r.text}`, area, group, done: false })),
  ];
}

/**
 * Toglie i promemoria degli eventi spostati, rinominati o cancellati: quelli da oggi in poi il cui
 * gruppo non esiste più nel calendario. Restano gli eventi passati e le cose aggiunte a mano.
 * Restituisce `null` se non c'è niente da togliere.
 */
export function dropGone(tasks: Task[], dues: Due[], current: Set<string>, days = 60) {
  const gone = new Set(
    dues
      // `key` c'è solo nei promemoria nati da un evento del calendario.
      .filter((d) => d.day >= 0 && d.day < days && !current.has(d.group) && tasks.some((t) => t.group === d.group && t.key))
      .map((d) => d.group),
  );
  if (!gone.size) return null;
  return { tasks: tasks.filter((t) => !gone.has(t.group)), dues: dues.filter((d) => !gone.has(d.group)) };
}
