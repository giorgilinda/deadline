import { toISODate } from "@/lib/deadline";

export const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.readonly";
const API = "https://www.googleapis.com/calendar/v3";
const TOKEN = "deadline-gtoken";
export const EVENTS_CACHE = "deadline-events";
const CALENDARS = "deadline-calendars";

export interface CalendarEvent {
  id: string;
  title: string;
  /** Data locale, AAAA-MM-GG. */
  date: string;
  /** Assente per gli eventi di tutto il giorno. */
  time?: string;
  place?: string;
  description?: string;
  /** Uguale per tutte le date di un evento che si ripete. */
  series?: string;
  /** Ha un link di videochiamata. */
  video?: boolean;
  /** Id del calendario da cui arriva. */
  calendar?: string;
}

interface GoogleEvent {
  id: string;
  status?: string;
  summary?: string;
  location?: string;
  description?: string;
  recurringEventId?: string;
  hangoutLink?: string;
  conferenceData?: unknown;
  start?: { date?: string; dateTime?: string };
}

export function toEvents(items: GoogleEvent[], calendar?: string): CalendarEvent[] {
  return items.flatMap((item) => {
    const { date, dateTime } = item.start ?? {};
    if (item.status === "cancelled" || (!date && !dateTime)) return [];
    const start = dateTime ? new Date(dateTime) : null;
    const pad = (n: number) => String(n).padStart(2, "0");
    return [{
      id: item.id,
      title: item.summary ?? "(senza titolo)",
      date: start ? toISODate(start) : (date as string),
      time: start ? `${pad(start.getHours())}:${pad(start.getMinutes())}` : undefined,
      place: item.location,
      description: item.description?.replace(/<[^>]*>/g, " ").slice(0, 2000),
      series: item.recurringEventId,
      video: Boolean(item.hangoutLink || item.conferenceData) || undefined,
      calendar,
    }];
  });
}

/** Il nome senza differenze di maiuscole e spazi. */
export const titleKey = (title: string) => title.trim().toLowerCase().replace(/\s+/g, " ");

export interface ShownEvent extends CalendarEvent {
  /** Altre date della stessa serie nel periodo. */
  more: number;
}

/** Toglie le copie presenti in più calendari e, di ogni serie, tiene solo la prossima data. */
export function tidy(events: CalendarEvent[]): ShownEvent[] {
  const seen = new Set<string>();
  const series = new Map<string, ShownEvent>();
  return events.flatMap((event) => {
    const copy = `${event.date}|${event.time ?? ""}|${titleKey(event.title)}`;
    if (seen.has(copy)) return [];
    seen.add(copy);
    const first = event.series ? series.get(event.series) : undefined;
    if (first) {
      first.more++;
      return [];
    }
    const shown = { ...event, more: 0 };
    if (event.series) series.set(event.series, shown);
    return [shown];
  });
}

/** Il token di Google dura circa un'ora: lo si tiene solo finché è valido. */
export function rememberToken(token: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(TOKEN) ?? "null") as { token: string } | null;
    if (saved?.token !== token) localStorage.setItem(TOKEN, JSON.stringify({ token, expires: Date.now() + 55 * 60_000 }));
  } catch {
    // Senza archivio si richiederà di nuovo il collegamento.
  }
}

export function readToken(): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(TOKEN) ?? "null") as { token: string; expires: number } | null;
    return saved && saved.expires > Date.now() ? saved.token : null;
  } catch {
    return null;
  }
}

export const forgetToken = () => localStorage.removeItem(TOKEN);

export function forgetCalendar() {
  forgetToken();
  localStorage.removeItem(EVENTS_CACHE);
  localStorage.removeItem(CALENDARS);
}

/** I calendari letti l'ultima volta. */
export function readCalendars(): { id: string; name: string }[] {
  try {
    return JSON.parse(localStorage.getItem(CALENDARS) ?? "[]") as { id: string; name: string }[];
  } catch {
    return [];
  }
}

async function get<T>(token: string, path: string): Promise<T> {
  const response = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(body?.error?.message ?? `Errore ${response.status}`);
  }
  return (await response.json()) as T;
}

/** Eventi dei prossimi `days` giorni da tutti i calendari visibili. */
export async function fetchEvents(token: string, days = 60): Promise<CalendarEvent[]> {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const query = new URLSearchParams({
    timeMin: from.toISOString(),
    timeMax: new Date(from.getTime() + days * 86_400_000).toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "100",
  });
  const { items: calendars = [] } = await get<{ items?: { id: string; summary?: string; summaryOverride?: string; selected?: boolean; primary?: boolean }[] }>(token, "/users/me/calendarList");
  const visible = calendars.filter((c) => c.selected || c.primary);
  localStorage.setItem(CALENDARS, JSON.stringify(visible.map((c) => ({ id: c.id, name: c.summaryOverride ?? c.summary ?? c.id }))));
  const lists = await Promise.all(
    visible.map(async (c) => {
      const { items = [] } = await get<{ items?: GoogleEvent[] }>(token, `/calendars/${encodeURIComponent(c.id)}/events?${query}`);
      return toEvents(items, c.id);
    }),
  );
  return lists.flat().sort((a, b) => `${a.date}${a.time ?? ""}`.localeCompare(`${b.date}${b.time ?? ""}`));
}
