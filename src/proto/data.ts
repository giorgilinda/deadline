/** Dati di esempio del prototipo. Le date sono giorni a partire da oggi. */

import { t } from "./i18n";
import type { When } from "./travel";

export interface AreaInfo {
  name: string;
  color: string;
}

export type Areas = Record<string, AreaInfo>;
export type Area = string;

/** Le aree di partenza: si possono rinominare, eliminare e aggiungere. */
export const DEFAULT_AREAS: Areas = {
  progetti: { name: "Progetti", color: "#5b7fc7" },
  lavoro: { name: "Cerco lavoro", color: "#3f9c85" },
  bambini: { name: "Bambini", color: "#c98a34" },
  vacanze: { name: "Vacanze", color: "#8b6cb8" },
};

export const areaInfo = (areas: Areas, id: Area): AreaInfo => areas[id] ?? { name: t("Senza area", "No area"), color: "#8a909c" };

/** L'area richiesta, o la prima rimasta se è stata eliminata. */
export const knownArea = (areas: Areas, id: Area): Area => (areas[id] ? id : Object.keys(areas)[0]);

export interface Task {
  id: string;
  area: Area;
  group: string;
  text: string;
  day: number;
  done: boolean;
  time?: string;
  url?: string;
  /** Se c'è, giorno e ora seguono l'evento. */
  when?: When;
  /** Minuti di anticipo rispetto a quel momento. */
  early?: number;
  /** Presente per i promemoria nati da un evento del calendario. */
  key?: string;
  /** Cambiato a mano: il calendario non lo sovrascrive. */
  edited?: boolean;
}

export interface Due {
  group: string;
  area: Area;
  day: number;
  /** Promemoria del calendario eliminati. */
  removed?: string[];
}

export const DUES: Due[] = [
  { group: "Festa a scuola", area: "bambini", day: 3 },
  { group: "Portfolio online", area: "progetti", day: 12 },
  { group: "Candidatura: Azienda A", area: "lavoro", day: 5 },
  { group: "Vacanze di primavera", area: "vacanze", day: 45 },
];

const task = (id: string, area: Area, group: string, text: string, day: number, time?: string): Task => ({
  id, area, group, text, day, time, done: false,
});

export const TASKS: Task[] = [
  task("1", "bambini", "Festa a scuola", "Comprare piatti e bicchieri", 0, "17:00"),
  task("2", "bambini", "Festa a scuola", "Mettere piatto e bicchiere nello zaino", 2),
  task("3", "lavoro", "Candidatura: Azienda A", "Adattare il CV", 0, "10:00"),
  task("4", "lavoro", "Candidatura: Azienda A", "Scrivere la lettera", 1),
  task("5", "progetti", "Portfolio online", "Scegliere 3 progetti da mostrare", 0, "14:30"),
  task("6", "progetti", "Portfolio online", "Scrivere le descrizioni", 4),
  task("7", "vacanze", "Vacanze di primavera", "Cercare il campus per i bambini", 1),
  task("8", "vacanze", "Vacanze di primavera", "Prenotare il campus", 10),
];

export const READY_LISTS: { name: string; area: Area; steps: { text: string; before: number }[] }[] = [
  {
    name: "Festa a scuola",
    area: "bambini",
    steps: [
      { text: "Comprare piatti e bicchieri", before: 3 },
      { text: "Mettere piatto e bicchiere nello zaino", before: 1 },
    ],
  },
  {
    name: "Compleanno di un compagno",
    area: "bambini",
    steps: [
      { text: "Rispondere all'invito", before: 7 },
      { text: "Comprare il regalo", before: 4 },
      { text: "Incartare e scrivere il biglietto", before: 1 },
    ],
  },
  {
    name: "Attività per le vacanze",
    area: "vacanze",
    steps: [
      { text: "Cercare le attività", before: 45 },
      { text: "Prenotare", before: 30 },
      { text: "Pagare e salvare la conferma", before: 21 },
    ],
  },
  {
    name: "Colloquio",
    area: "lavoro",
    steps: [
      { text: "Studiare l'azienda", before: 3 },
      { text: "Preparare esempi dal brag vault", before: 2 },
      { text: "Provare link, microfono e vestiti", before: 1 },
    ],
  },
];
