import { addDays } from "@/lib/deadline";
import { groupLabel } from "./i18n";
import type { AppState } from "./state";

export const DEFAULT_TIME = "19:00";
/** Un promemoria viene inviato entro questo ritardo; oltre non ha più senso. */
const WINDOW_MINUTES = 120;

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Data e ora locali nel fuso della persona. */
export function localNow(now: Date, timeZone: string): { date: string; time: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(now).map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

/** I promemoria da notificare adesso: di oggi, non fatti, con l'orario appena passato. */
export function dueReminders(state: AppState, now: { date: string; time: string }) {
  return state.tasks.flatMap((task) => {
    const time = task.time ?? DEFAULT_TIME;
    const late = minutes(now.time) - minutes(time);
    if (task.done || addDays(state.savedOn, task.day) !== now.date || late < 0 || late > WINDOW_MINUTES) return [];
    return [{ key: `${task.id}|${now.date}|${time}`, title: task.text, body: groupLabel(task.group, state.lang ?? "it"), url: task.url }];
  });
}
