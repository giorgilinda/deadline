/** Ora di uscita e link a Google Maps. Il link non richiede chiavi API. */

export type Mode = "walking" | "driving" | "transit" | "bicycling";

export const mapsUrl = (destination: string, mode: Mode): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=${mode}`;

/** `dayShift` è negativo quando bisogna uscire il giorno prima. */
export const leaveAt = (arriveBy: string, minutesBefore: number): { time: string; dayShift: number } => {
  const [h, m] = arriveBy.split(":").map(Number);
  const total = h * 60 + m - minutesBefore;
  const dayShift = Math.floor(total / 1440);
  const rest = total - dayShift * 1440;
  const pad = (n: number) => String(n).padStart(2, "0");
  return { time: `${pad(Math.floor(rest / 60))}:${pad(rest % 60)}`, dayShift };
};
