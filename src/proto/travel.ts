import { t } from "./i18n";

/** Ora di uscita e link a Google Maps. Il link non richiede chiavi API. */

export type Mode = "walking" | "driving" | "transit" | "bicycling";

export const mapsUrl = (destination: string, mode: Mode): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=${mode}`;

/** `dayShift` è negativo quando bisogna uscire il giorno prima. */
/** "Alla data e ora dell'evento" o "di uscita": il promemoria segue l'evento. */
export type When = "event" | "leave";

export interface Moment {
  day: number;
  time?: string;
}

export interface Anchors {
  event: Moment;
  /** Manca per gli eventi online o senza orario. */
  leave?: Moment;
}

export const whenName = (when: When) =>
  when === "event" ? t("all'ora dell'evento", "at the event time") : t("all'ora di uscita", "at departure time");

export const leaveAt = (arriveBy: string, minutesBefore: number): { time: string; dayShift: number } => {
  const [h, m] = arriveBy.split(":").map(Number);
  const total = h * 60 + m - minutesBefore;
  const dayShift = Math.floor(total / 1440);
  const rest = total - dayShift * 1440;
  const pad = (n: number) => String(n).padStart(2, "0");
  return { time: `${pad(Math.floor(rest / 60))}:${pad(rest % 60)}`, dayShift };
};

/** Il momento agganciato, con l'eventuale anticipo in minuti. */
export function momentFor(anchors: Anchors, when: When, early = 0): Moment {
  const anchor = anchors[when] ?? anchors.event;
  if (!anchor.time || !early) return anchor;
  const { time, dayShift } = leaveAt(anchor.time, early);
  return { day: Math.max(0, anchor.day + dayShift), time };
}

export const whenLabel = (when: When, early?: number) =>
  early ? `${early} min ${when === "event" ? t("prima dell'evento", "before the event") : t("prima dell'uscita", "before leaving")}` : whenName(when);
