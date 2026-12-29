/** Logica pura delle scadenze. Le date sono stringhe locali "YYYY-MM-DD". */

export interface Step {
  id: string;
  text: string;
  date: string;
  done: boolean;
}

export interface Deadline {
  id: string;
  title: string;
  due: string;
  steps: Step[];
}

export interface Template {
  id: string;
  name: string;
  /** `before` = giorni di anticipo rispetto alla scadenza. */
  steps: { text: string; before: number }[];
}

export const TEMPLATES: Template[] = [
  {
    id: "generico",
    name: "Generico",
    steps: [
      { text: "Capire cosa serve", before: 14 },
      { text: "Preparare una prima versione", before: 7 },
      { text: "Rivedere e correggere", before: 2 },
    ],
  },
  {
    id: "documento",
    name: "Consegna di un documento",
    steps: [
      { text: "Raccogliere dati e allegati", before: 21 },
      { text: "Compilare", before: 10 },
      { text: "Controllare e firmare", before: 4 },
      { text: "Inviare e salvare la ricevuta", before: 1 },
    ],
  },
  {
    id: "festa",
    name: "Festa o compleanno",
    steps: [
      { text: "Decidere data, luogo e invitati", before: 30 },
      { text: "Mandare gli inviti", before: 21 },
      { text: "Comprare il regalo", before: 10 },
      { text: "Ordinare torta e spesa", before: 4 },
      { text: "Preparare tutto", before: 1 },
    ],
  },
  {
    id: "viaggio",
    name: "Viaggio",
    steps: [
      { text: "Controllare documenti", before: 45 },
      { text: "Prenotare trasporto e alloggio", before: 30 },
      { text: "Fare la lista valigia", before: 5 },
      { text: "Fare le valigie", before: 1 },
    ],
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

export const toISODate = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const addDays = (iso: string, days: number): string => {
  const [y, m, d] = iso.split("-").map(Number);
  return toISODate(new Date(y, m - 1, d + days));
};

export const formatDate = (iso: string): string => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("it-IT", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/**
 * Bozza dei passi a partire da un template. Un passo che cadrebbe nel passato
 * viene spostato a oggi, senza mai superare la scadenza.
 */
export const draftSteps = (
  template: Template,
  due: string,
  today: string,
  newId: () => string
): Step[] =>
  template.steps.map(({ text, before }) => {
    let date = addDays(due, -before);
    if (date < today) date = today < due ? today : due;
    return { id: newId(), text, date, done: false };
  });

export interface TodayItem {
  deadlineId: string;
  deadlineTitle: string;
  stepId: string | null;
  text: string;
  date: string;
  overdue: boolean;
}

/**
 * Le voci di "oggi": passi non fatti con data odierna o passata, più le
 * scadenze di oggi o passate senza passi aperti. Le più vecchie per prime.
 */
export const todayItems = (
  deadlines: Deadline[],
  today: string,
  limit = 3
): TodayItem[] =>
  deadlines
    .flatMap((d): TodayItem[] => {
      const open = d.steps.filter((s) => !s.done);
      const base = { deadlineId: d.id, deadlineTitle: d.title };
      if (d.steps.length === 0 && d.due <= today) {
        return [
          { ...base, stepId: null, text: "Scadenza", date: d.due, overdue: d.due < today },
        ];
      }
      return open
        .filter((s) => s.date <= today)
        .map((s) => ({
          ...base,
          stepId: s.id,
          text: s.text,
          date: s.date,
          overdue: s.date < today,
        }));
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit);
