import React, { useCallback, useEffect, useState } from "react";
import { EVENTS_CACHE, fetchEvents, forgetToken, readToken, tidy, titleKey, type CalendarEvent, type ShownEvent } from "@/lib/calendar";
import { toISODate } from "@/lib/deadline";
import { signIn, supabase } from "@/lib/supabase";
import { AREAS, type Area, type Task } from "./data";
import { planReminders, suggestPlan, type Plan, type Reminder } from "./plan";
import { leaveAt, mapsUrl, type Mode } from "./travel";

interface Props {
  plans: Record<string, Plan>;
  onPlan: (id: string, plan: Plan) => void;
  dayName: (day: number) => string;
  added: string[];
  tasks: Task[];
  onToggle: (id: string) => void;
  onConfirm: (list: Confirmation[]) => void;
}

export interface Confirmation {
  group: string;
  area: Area;
  day: number;
  reminders: Reminder[];
}

const MODES: Record<Mode, string> = { walking: "A piedi", driving: "In auto", transit: "Con i mezzi", bicycling: "In bici" };

const readCache = (): CalendarEvent[] | null => {
  try {
    return JSON.parse(localStorage.getItem(EVENTS_CACHE) ?? "null") as CalendarEvent[] | null;
  } catch {
    return null;
  }
};

const groupOf = (event: CalendarEvent) =>
  `${event.title} · ${new Date(`${event.date}T12:00`).toLocaleDateString("it-IT", { day: "numeric", month: "short" })}`;

/** Chiede all'AI cosa preparare; titolo e descrizione dell'evento vengono inviati ad Anthropic. */
async function askAI(event: CalendarEvent, daysAway: number): Promise<Pick<Plan, "area" | "bring" | "todos">> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  const { title, description, place, date, time } = event;
  const response = await fetch("/api/suggest", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ title, description, place, date, time, daysAway }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? "L'AI non risponde.");
  return body;
}

/** Gli appuntamenti veri dal calendario, con i promemoria da attivare. */
export default function CalendarEvents({ plans, onPlan, dayName, added, tasks, onToggle, onConfirm }: Props) {
  const [events, setEvents] = useState<CalendarEvent[] | null>(readCache);
  const [message, setMessage] = useState("");

  const load = useCallback(async (token: string) => {
    try {
      const next = await fetchEvents(token);
      setEvents(next);
      localStorage.setItem(EVENTS_CACHE, JSON.stringify(next));
      setMessage("Aggiornato dal calendario.");
    } catch (error) {
      // Permesso mancante o scaduto: al prossimo clic si richiede di nuovo a Google.
      if (/scope|credential/i.test((error as Error).message)) forgetToken();
      setMessage(`Non riesco a leggere il calendario: ${(error as Error).message}`);
    }
  }, []);

  useEffect(() => {
    const token = readToken();
    if (token) void load(token);
  }, [load]);

  const refresh = () => {
    const token = readToken();
    if (token) void load(token);
    else void signIn();
  };

  const today = toISODate(new Date());
  const [asking, setAsking] = useState("");
  const [aiNote, setAiNote] = useState<Record<string, string>>({});

  const view = (event: ShownEvent) => {
    const day = Math.round((Date.parse(event.date) - Date.parse(today)) / 86_400_000);
    // Il piano è legato al nome: fa da modello per gli eventi che ritornano.
    const key = titleKey(event.title);
    const saved = plans[key];
    const plan = saved ? { ...saved, place: saved.place || event.place || "" } : suggestPlan(event);
    const group = groupOf(event);
    return { event, day, key, plan, group, reminders: planReminders(event, day, plan) };
  };
  const shown = tidy((events ?? []).filter((e) => e.date >= today)).map(view);

  // I modelli salvati si attivano da soli sulle nuove date.
  useEffect(() => {
    const due = shown.filter((v) => v.plan.auto && !added.includes(v.group));
    if (due.length) onConfirm(due.map((v) => ({ group: v.group, area: v.plan.area, day: v.day, reminders: v.reminders })));
  });

  const suggest = async (key: string, plan: Plan, event: ShownEvent, day: number) => {
    setAsking(event.id);
    setAiNote((n) => ({ ...n, [event.id]: "" }));
    try {
      const { area, bring, todos } = await askAI(event, day);
      onPlan(key, { ...plan, area, bring, todos });
      setAiNote((n) => ({ ...n, [event.id]: "Proposta dell'AI: controllala, poi attiva i promemoria." }));
    } catch (error) {
      setAiNote((n) => ({ ...n, [event.id]: (error as Error).message }));
    }
    setAsking("");
  };

  return (
    <>
      <h2>Dal tuo calendario</h2>
      <button onClick={refresh}>{events ? "Aggiorna dal calendario" : "Collega Google Calendar"}</button>
      <p className="muted" role="status">{message}</p>
      {events && events.length === 0 && <p className="muted">Nessun evento nei prossimi 60 giorni.</p>}
      {shown.map(({ event, day, key, plan, group, reminders }) => {
        const set = (patch: Partial<Plan>) => onPlan(key, { ...plan, ...patch });
        const leave = event.time ? leaveAt(event.time, plan.minutes + plan.margin) : null;
        const addOnEnter = (e: React.FormEvent<HTMLFormElement>, add: (text: string, form: HTMLFormElement) => void) => {
          e.preventDefault();
          const form = e.currentTarget;
          const text = (form.elements.namedItem("text") as HTMLInputElement).value.trim();
          if (!text) return;
          add(text, form);
          form.reset();
        };

        return (
          <details key={event.id} className="event" style={{ "--area": AREAS[plan.area].color } as React.CSSProperties}>
            <summary>
              {event.title}
              <small>{dayName(day)}{event.time ? ` · ${event.time}` : ""}{event.place ? ` · ${event.place}` : ""}{event.more ? ` · si ripete (altre ${event.more} date)` : ""}{added.includes(group) ? " · promemoria attivi ✓" : ""}</small>
            </summary>

            <button disabled={asking === event.id} onClick={() => void suggest(key, plan, event, day)}>
              {asking === event.id ? "Ci penso…" : "Suggerisci con l'AI"}
            </button>
            <p className="muted" role="status">{aiNote[event.id]}</p>

            <label className="field">
              Area
              <select value={plan.area} onChange={(e) => set({ area: e.target.value as Area })}>
                {(Object.keys(AREAS) as Area[]).map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
              </select>
            </label>

            <h3>Cosa porti?</h3>
            <ul className="plain">
              {plan.bring.map((item) => (
                <li key={item} className="entry">
                  {item}
                  <button aria-label={`Togli ${item}`} onClick={() => set({ bring: plan.bring.filter((b) => b !== item) })}>✕</button>
                </li>
              ))}
            </ul>
            <form className="row" onSubmit={(e) => addOnEnter(e, (text) => !plan.bring.includes(text) && set({ bring: [...plan.bring, text] }))}>
              <input name="text" aria-label="Aggiungi una cosa da portare" placeholder="Es. coperta" />
              <button type="submit" style={{ flex: "none" }}>Aggiungi</button>
            </form>

            <h3>Da fare prima</h3>
            <ul className="plain">
              {plan.todos.map((todo) => (
                <li key={todo.text} className="entry">
                  <span>{todo.text} <small>{todo.before} giorni prima</small></span>
                  <button aria-label={`Togli ${todo.text}`} onClick={() => set({ todos: plan.todos.filter((t) => t.text !== todo.text) })}>✕</button>
                </li>
              ))}
            </ul>
            <form
              className="row"
              onSubmit={(e) => addOnEnter(e, (text, form) => {
                const before = Number((form.elements.namedItem("before") as HTMLInputElement).value) || 0;
                if (!plan.todos.some((t) => t.text === text)) set({ todos: [...plan.todos, { text, before }] });
              })}
            >
              <input name="text" aria-label="Cosa fare prima" placeholder="Es. comprare i biglietti" />
              <input name="before" type="number" min={0} defaultValue={7} aria-label="Quanti giorni prima" style={{ flex: "0 0 4.5rem" }} />
              <button type="submit" style={{ flex: "none" }}>Aggiungi</button>
            </form>

            {event.time && (
              <>
                <h3>Come arrivare</h3>
                <div className="fields">
                  <label className="field wide">
                    Dove
                    <input value={plan.place} onChange={(e) => set({ place: e.target.value })} placeholder="Indirizzo o nome del posto" />
                  </label>
                  <label className="field wide">
                    Come
                    <select value={plan.mode} onChange={(e) => set({ mode: e.target.value as Mode })}>
                      {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  <label className="field">
                    Minuti di strada
                    <input type="number" min={0} value={plan.minutes} onChange={(e) => set({ minutes: Math.max(0, Number(e.target.value) || 0) })} />
                  </label>
                  <label className="field">
                    Margine (min)
                    <input type="number" min={0} value={plan.margin} onChange={(e) => set({ margin: Math.max(0, Number(e.target.value) || 0) })} />
                  </label>
                </div>
                {plan.place.trim() && leave && (
                  <p className="leave">
                    Esci alle <b>{leave.time}</b>
                    <a className="maps" href={mapsUrl(plan.place, plan.mode)} target="_blank" rel="noreferrer noopener">Controlla il percorso in Google Maps ↗</a>
                  </p>
                )}
              </>
            )}

            <h3>Ti ricorderò</h3>
            <ol className="timeline">
              {[...reminders].sort((a, b) => a.day - b.day).map((r) => {
                const task = tasks.find((t) => t.id === `${group}-${r.text}`);
                const text = <span className={task?.done ? "done" : undefined}>{r.text}</span>;
                return (
                  <li key={r.text}>
                    <small>{dayName(r.day)} · ore {r.time ?? "19:00"}</small>
                    {task ? (
                      <label className="check">
                        <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />
                        {text}
                      </label>
                    ) : text}
                  </li>
                );
              })}
            </ol>
            <button className="confirm" disabled={reminders.length === 0} onClick={() => { set({ auto: true }); onConfirm([{ group, area: plan.area, day, reminders }]); }}>
              {added.includes(group) ? "Aggiorna i promemoria ✓" : "Attiva questi promemoria"}
            </button>
            {plan.auto && (
              <p className="muted">
                Salvato come modello per “{event.title}”: le prossime volte si attiva da solo.{" "}
                <button onClick={() => set({ auto: false })}>Non ripetere</button>
              </p>
            )}
          </details>
        );
      })}
    </>
  );
}
