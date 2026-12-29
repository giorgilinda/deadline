/** Dati di esempio del prototipo. Le date sono giorni a partire da oggi. */

export const AREAS = {
  progetti: { name: "Progetti", color: "#9bb5f7" },
  lavoro: { name: "Cerco lavoro", color: "#8ad6bf" },
  bambini: { name: "Bambini", color: "#ffc56e" },
  vacanze: { name: "Vacanze", color: "#d8b2f4" },
} as const;

export type Area = keyof typeof AREAS;

export interface Task {
  id: string;
  area: Area;
  group: string;
  text: string;
  day: number;
  done: boolean;
  time?: string;
  url?: string;
}

export interface Due {
  group: string;
  area: Area;
  day: number;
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

export const STAGES = ["Da inviare", "Inviata", "Colloquio", "Risposta"];

export const JOBS = [
  { id: "a", company: "Azienda A", role: "Frontend developer", stage: 0, next: "Inviare CV e lettera", day: 5 },
  { id: "b", company: "Azienda B", role: "Product engineer", stage: 1, next: "Risentire", day: 2 },
  { id: "c", company: "Azienda C", role: "Full-stack developer", stage: 2, next: "Colloquio tecnico", day: 8 },
];
