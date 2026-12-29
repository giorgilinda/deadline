import { DUES, TASKS, type Areas, type Due, type Task } from "./data";
import type { Lang } from "./i18n";
import type { Plan } from "./plan";
import { GROUPS_EN } from "./starters";

/** Dati salvati. I giorni sono contati a partire da `savedOn`. */
export interface AppState {
  savedOn: string;
  tasks: Task[];
  dues: Due[];
  areas?: Areas;
  /** Senza voce, italiano. */
  lang?: Lang;
  /** Scelte per gli eventi del calendario, per id. */
  plans?: Record<string, Plan>;
  /** Modelli, creati solo su richiesta. */
  templates?: Record<string, Plan>;
  /** Dati di prima: le liste pronte erano tra le scelte degli eventi. */
  readyLists?: boolean;
  /** Scadenze eliminate: non si riattivano da sole. */
  hidden?: string[];
  /** Calendari da leggere o no, per id. Senza voce vale la scelta fatta in Google. */
  calendarsOn?: Record<string, boolean>;
  /** Area predefinita per gli eventi di ogni calendario, per id. */
  calendarAreas?: Record<string, string>;
}

export const sampleState = (today: string): AppState => ({ savedOn: today, tasks: TASKS, dues: DUES });

/** Ricalcola i giorni relativi quando i dati sono stati salvati in un giorno diverso. */
export function rebase(state: AppState, today: string): AppState {
  const passed = Math.round((Date.parse(today) - Date.parse(state.savedOn)) / 86_400_000);
  if (!passed) return state;
  const shift = <T extends { day: number }>(items: T[]) => items.map((x) => ({ ...x, day: x.day - passed }));
  return { ...state, savedOn: today, tasks: shift(state.tasks), dues: shift(state.dues) };
}

/** Toglie gli esempi, per non copiarli nell'account al primo accesso. */
export function withoutSamples(state: AppState): AppState {
  const taskIds = new Set(TASKS.map((t) => t.id));
  const tasks = state.tasks.filter((t) => !taskIds.has(t.id));
  const groups = new Set(tasks.map((t) => t.group));
  const sampleGroups = new Set(DUES.flatMap((d) => [d.group, GROUPS_EN[d.group]]));
  return {
    ...state,
    tasks,
    dues: state.dues.filter((d) => !sampleGroups.has(d.group) || groups.has(d.group)),
  };
}
