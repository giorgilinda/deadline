/** Italiano e inglese. I testi scritti dall'utente non vengono tradotti. */
export type Lang = "it" | "en";

let current: Lang = "it";

export const setLang = (lang: Lang) => {
  current = lang;
};
export const getLang = () => current;
export const locale = () => (current === "en" ? "en-GB" : "it-IT");
/** Le due versioni di un testo dell'interfaccia. */
export const t = (it: string, en: string) => (current === "en" ? en : it);

const MONTHS: Record<string, string> = {
  gen: "Jan", feb: "Feb", mar: "Mar", apr: "Apr", mag: "May", giu: "Jun",
  lug: "Jul", ago: "Aug", set: "Sep", ott: "Oct", nov: "Nov", dic: "Dec",
};

/**
 * Il nome del gruppo come va mostrato. Il gruppo salvato resta in italiano perché
 * identifica l'evento: qui si traduce solo il mese in fondo.
 */
export function groupLabel(group: string, lang: Lang = current): string {
  if (lang !== "en") return group;
  if (group === "Aggiunta da me") return "Added by me";
  return group.replace(/( · \d+ )(\p{L}+)$/u, (all, start: string, month: string) => (MONTHS[month] ? start + MONTHS[month] : all));
}
