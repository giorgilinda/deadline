/** Modelli iniziali e dati di esempio nelle due lingue. Ciò che hai modificato resta com'è. */
import { DUES, READY_LISTS, TASKS, type Due, type Task } from "./data";
import type { Lang } from "./i18n";
import type { Plan } from "./plan";

/** Nome e passi in inglese, nello stesso ordine di READY_LISTS. */
const LISTS_EN: [string, string[]][] = [
  ["School party", ["Buy plates and cups", "Put a plate and a cup in the backpack"]],
  ["Classmate's birthday", ["Reply to the invitation", "Buy the present", "Wrap it and write the card"]],
  ["Holiday activities", ["Look for activities", "Book", "Pay and save the confirmation"]],
  ["Job interview", ["Research the company", "Prepare examples from your brag doc", "Test the link, microphone and outfit"]],
];

const keyOf = (name: string) => name.toLowerCase();

/** Rinomina e traduce i modelli iniziali rimasti come sono nati. */
export function localizeTemplates(templates: Record<string, Plan>, lang: Lang): Record<string, Plan> {
  const lists = READY_LISTS.map((list, i) => {
    const it = { key: keyOf(list.name), steps: list.steps.map((s) => s.text) };
    const en = { key: keyOf(LISTS_EN[i][0]), steps: LISTS_EN[i][1] };
    return { list, it, en };
  });
  return Object.fromEntries(
    Object.entries(templates).map(([key, plan]) => {
      for (const { list, it, en } of lists) {
        const [from, to] = lang === "en" ? [it, en] : [en, it];
        const untouched =
          key === from.key &&
          !plan.auto && !plan.bring.length && !plan.place && !plan.changes &&
          plan.todos.length === list.steps.length &&
          plan.todos.every((t, n) => t.text === from.steps[n] && t.before === list.steps[n].before && !t.time && !t.when);
        // Non si sovrascrive un modello tuo con lo stesso nome.
        if (untouched && !templates[to.key]) return [to.key, { ...plan, todos: plan.todos.map((t, n) => ({ ...t, text: to.steps[n] })) }];
      }
      return [key, plan];
    }),
  );
}

/** Testi degli esempi in inglese, per id. */
const TASKS_EN: Record<string, string> = {
  "1": "Buy plates and cups",
  "2": "Put a plate and a cup in the backpack",
  "3": "Tailor the CV",
  "4": "Write the cover letter",
  "5": "Pick 3 projects to show",
  "6": "Write the descriptions",
  "7": "Look for a kids' holiday camp",
  "8": "Book the camp",
};
export const GROUPS_EN: Record<string, string> = {
  "Festa a scuola": "School party",
  "Portfolio online": "Online portfolio",
  "Candidatura: Azienda A": "Application: Company A",
  "Vacanze di primavera": "Spring break",
};
const GROUPS_IT = Object.fromEntries(Object.entries(GROUPS_EN).map(([it, en]) => [en, it]));

export function localizeSamples(tasks: Task[], dues: Due[], lang: Lang): { tasks: Task[]; dues: Due[] } {
  const groups = lang === "en" ? GROUPS_EN : GROUPS_IT;
  const sampleDues = new Set(DUES.map((d) => d.group));
  return {
    tasks: tasks.map((task) => {
      const sample = TASKS.find((s) => s.id === task.id);
      if (!sample) return task;
      const [from, to] = lang === "en" ? [sample.text, TASKS_EN[sample.id]] : [TASKS_EN[sample.id], sample.text];
      return { ...task, text: task.text === from ? to : task.text, group: groups[task.group] ?? task.group };
    }),
    // Solo i gruppi d'esempio: quelli del calendario hanno anche la data nel nome.
    dues: dues.map((d) => (groups[d.group] && (sampleDues.has(d.group) || sampleDues.has(groups[d.group])) ? { ...d, group: groups[d.group] } : d)),
  };
}
