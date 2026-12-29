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
