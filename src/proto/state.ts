import { DUES, JOBS, TASKS, type Due, type Task } from "./data";
import type { Plan } from "./plan";

/** Dati salvati. I giorni sono contati a partire da `savedOn`. */
export interface AppState {
  savedOn: string;
  tasks: Task[];
  dues: Due[];
  jobs: typeof JOBS;
  /** Scelte per gli eventi del calendario, per id. */
  plans?: Record<string, Plan>;
}

export const sampleState = (today: string): AppState => ({ savedOn: today, tasks: TASKS, dues: DUES, jobs: JOBS });

/** Ricalcola i giorni relativi quando i dati sono stati salvati in un giorno diverso. */
export function rebase(state: AppState, today: string): AppState {
  const passed = Math.round((Date.parse(today) - Date.parse(state.savedOn)) / 86_400_000);
  if (!passed) return state;
  const shift = <T extends { day: number }>(items: T[]) => items.map((x) => ({ ...x, day: x.day - passed }));
  return { ...state, savedOn: today, tasks: shift(state.tasks), dues: shift(state.dues), jobs: shift(state.jobs) };
}

/** Toglie gli esempi, per non copiarli nell'account al primo accesso. */
export function withoutSamples(state: AppState): AppState {
  const taskIds = new Set(TASKS.map((t) => t.id));
  const jobIds = new Set(JOBS.map((j) => j.id));
  const tasks = state.tasks.filter((t) => !taskIds.has(t.id));
  const groups = new Set(tasks.map((t) => t.group));
  const sampleGroups = new Set(DUES.map((d) => d.group));
  return {
    ...state,
    tasks,
    dues: state.dues.filter((d) => !sampleGroups.has(d.group) || groups.has(d.group)),
    jobs: state.jobs.filter((j) => !jobIds.has(j.id)),
  };
}
