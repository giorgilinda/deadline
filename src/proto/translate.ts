import { titleKey } from "@/lib/calendar";
import { DEFAULT_AREAS, type Areas, type Task } from "./data";
import type { Lang } from "./i18n";
import type { Plan } from "./plan";

const AREAS_EN: Record<string, string> = { progetti: "Projects", lavoro: "Job search", bambini: "Kids", vacanze: "Holidays" };

/** Le aree di partenza seguono la lingua, finché non le rinomini. */
export function localizeAreas(areas: Areas, lang: Lang): Areas {
  return Object.fromEntries(
    Object.entries(areas).map(([id, info]) => {
      const original = DEFAULT_AREAS[id]?.name;
      const untouched = original !== undefined && (info.name === original || info.name === AREAS_EN[id]);
      return [id, untouched ? { ...info, name: lang === "en" ? AREAS_EN[id] : original }  : info];
    }),
  );
}

/** Le proposte automatiche dell'app (non quelle scritte dall'utente), nelle due lingue. */
export const PROPOSALS: [string, string][] = [
  ["Scegliere cosa vedere e fare", "Choose what to see and do"],
  ["Comprare i biglietti", "Buy the tickets"],
  ["Studiare l'azienda", "Research the company"],
  ["Preparare le risposte", "Prepare your answers"],
];
export const THINGS: [string, string][] = [
  ["Coperta", "Blanket"],
  ["Bicchieri", "Cups"],
  ["Piatti", "Plates"],
  ["Regalo", "Present"],
];

const PREFIXES: [string, string][] = [
  ["Controllare di avere: ", "Check you have: "],
  ["Preparare: ", "Get ready: "],
  ["Domani: ", "Tomorrow: "],
  ["Uscire per: ", "Leave for: "],
];

/** Riscrive nella nuova lingua i promemoria creati dall'app, senza toccare quelli modificati a mano. */
export function translateTasks(tasks: Task[], plans: Record<string, Plan>, lang: Lang): Task[] {
  const [from, to] = lang === "en" ? [0, 1] : [1, 0];
  const word = (text: string, list: [string, string][]) => {
    const pair = list.find((p) => p[from].toLowerCase() === text.toLowerCase());
    if (!pair) return text;
    return text === text.toLowerCase() ? pair[to].toLowerCase() : pair[to];
  };

  return tasks.map((task) => {
    if (!task.key || task.edited) return task;
    // Se l'evento ha scelte salvate, cose e passi sono testi tuoi.
    const own = Boolean(plans[titleKey(task.group.replace(/ · [^·]*$/, ""))]);
    let { key, text } = task;
    if (key.startsWith("todo:")) {
      if (own) return task;
      text = word(text, PROPOSALS);
      key = `todo:${text}`;
    } else if (key === "soon") {
      text = text.replace(lang === "en" ? /^Alle (?=\d)/ : /^At (?=\d)/, lang === "en" ? "At " : "Alle ");
    } else {
      const prefix = PREFIXES.find((p) => text.startsWith(p[from]));
      if (!prefix) return task;
      let rest = text.slice(prefix[from].length);
      if (!own && (key === "check" || key === "prepare")) rest = rest.split(", ").map((x) => word(x, THINGS)).join(", ");
      text = prefix[to] + rest;
    }
    return text === task.text ? task : { ...task, key, text, id: `${task.group}-${text}` };
  });
}
