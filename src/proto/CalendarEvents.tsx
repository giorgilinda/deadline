import React, { useCallback, useEffect, useState, useRef } from "react";
import { dropGone, syncAlerts, type Confirmation } from "./confirm";
import { EVENTS_CACHE, fetchEvents, forgetToken, readToken, tidy, titleKey, type CalendarEvent, type ShownEvent } from "@/lib/calendar";
import { toISODate } from "@/lib/deadline";
import { signIn, supabase } from "@/lib/supabase";
import { areaInfo, knownArea, type Area, type Areas, type Task, type Due } from "./data";
import EditForm from "./EditForm";
import Today, { type TaskActions, type TodayEvent } from "./Today";
import { anchorsOf, applyTemplate, looksOnline, planReminders, suggestPlan, type Plan, type Reminder, templateFrom } from "./plan";
import { leaveAt, mapsUrl, type Mode, momentFor, whenLabel } from "./travel";
import { getLang, t } from "./i18n";

interface Props {
  calendarAreas: Record<string, string>;
  calendarsOn: Record<string, boolean>;
  /** Scadenze eliminate a mano. */
  hidden: string[];
  plans: Record<string, Plan>;
  onPlan: (id: string, plan: Plan) => void;
  templates: Record<string, Plan>;
  onTemplate: (name: string, plan: Plan) => void;
  /** Promemoria eliminati a mano da un evento. */
  removedOf: (group: string) => string[];
  onSync: (tasks: Task[]) => void;
  dues: Due[];
  onPrune: (next: { tasks: Task[]; dues: Due[] }) => void;
  dayName: (day: number) => string;
  added: string[];
  tasks: Task[];
  actions: TaskActions;
  /** Toglie tutti i promemoria di un evento. */
  onDismiss: (group: string) => void;
  onConfirm: (list: Confirmation[]) => void;
  areas: Areas;
}

const modes = (): Record<Mode, string> => ({
  walking: t("A piedi", "Walking"),
  driving: t("In auto", "Driving"),
  transit: t("Con i mezzi", "Public transport"),
  bicycling: t("In bici", "Cycling"),
});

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
async function askAI(event: CalendarEvent, daysAway: number, areas: Areas): Promise<Pick<Plan, "area" | "bring" | "todos">> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  const { title, description, place, date, time } = event;
  const response = await fetch("/api/suggest", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ title, description, place, date, time, daysAway, lang: getLang(), areas: Object.entries(areas).map(([id, a]) => ({ id, name: a.name })) }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? t("L'AI non risponde.", "The AI is not responding."));
  return body;
}

/** Gli appuntamenti veri dal calendario: attiva i promemoria e permette di modificarli. */
export default function CalendarEvents({ calendarsOn, hidden, calendarAreas, plans, onPlan, templates, onTemplate, removedOf, onSync, dues, onPrune, dayName, added, tasks, actions, onDismiss, onConfirm, areas }: Props) {
  const [events, setEvents] = useState<CalendarEvent[] | null>(readCache);
  const [message, setMessage] = useState("");

  const chosen = JSON.stringify(calendarsOn);
  // La copia salvata può essere vecchia: i promemoria cambiano solo dopo una lettura vera.
  const [readFor, setReadFor] = useState("");
  // Vero dopo una lettura completa, finché non si sono tolti gli eventi spariti.
  const prune = useRef(false);
  const load = useCallback(async (token: string) => {
    try {
      let complete = true;
      const next = await fetchEvents(token, 60, JSON.parse(chosen) as Record<string, boolean>, () => (complete = false));
      prune.current = complete;
      setReadFor(chosen);
      setEvents(next);
      localStorage.setItem(EVENTS_CACHE, JSON.stringify(next));
      setMessage(t("Aggiornato dal calendario.", "Updated from your calendar."));
    } catch (error) {
      // Permesso mancante o scaduto: al prossimo clic si richiede di nuovo a Google.
      if (/scope|credential/i.test((error as Error).message)) forgetToken();
      setMessage(`${t("Non riesco a leggere il calendario", "I can't read the calendar")}: ${(error as Error).message}`);
    }
  }, [chosen]);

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

  const [editing, setEditing] = useState("");

  // I nomi dei modelli si mostrano con la prima lettera maiuscola.
  const label = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);

  const areaOf = (event: CalendarEvent) => {
    const id = calendarAreas[event.calendar ?? ""];
    return areas[id] ? id : undefined;
  };

  const view = (event: ShownEvent) => {
    const day = Math.round((Date.parse(event.date) - Date.parse(today)) / 86_400_000);
    // Le scelte sono legate al nome; un modello vale da solo se ha la spunta.
    const key = titleKey(event.title);
    const saved = plans[key];
    const fromCalendar = areaOf(event);
    const base = saved
      ? { ...saved, place: saved.place || event.place || "", online: saved.online ?? looksOnline(event) }
      : templates[key]?.auto
        ? applyTemplate(suggestPlan(event), templates[key])
        : { ...suggestPlan(event), ...(fromCalendar ? { area: fromCalendar } : {}) };
    const plan = { ...base, area: knownArea(areas, base.area) };
    const group = groupOf(event);
    return { event, day, key, plan, group, reminders: planReminders(event, day, plan) };
  };
  // Fra due copie dello stesso evento vince quella del calendario con un'area.
  const upcoming = (events ?? [])
    .filter((e) => e.date >= today && calendarsOn[e.calendar ?? ""] !== false)
    .sort((a, b) => `${a.date}${a.time ?? ""}`.localeCompare(`${b.date}${b.time ?? ""}`) || Number(!areaOf(a)) - Number(!areaOf(b)));
  const shown = tidy(upcoming).map(view);

  // Ogni evento attiva da solo i suoi promemoria, tranne quelli eliminati a mano.
  useEffect(() => {
    if (readFor !== chosen) return;
    if (prune.current) {
      prune.current = false;
      // Tutte le date, anche quelle che l'elenco non mostra.
      const next = dropGone(tasks, dues, new Set(upcoming.map(groupOf)));
      if (next) {
        onPrune(next);
        return;
      }
    }
    const moved = (v: TodayEvent) => {
      const anchors = anchorsOf(v.event, v.day, v.plan);
      return tasks.some((t) => {
        if (t.group !== v.group || !t.when) return false;
        const at = momentFor(anchors, t.when, t.early);
        return t.day !== at.day || t.time !== at.time;
      });
    };
    const due = shown.filter((v) => !hidden.includes(v.group) && (!added.includes(v.group) || moved(v)));
    if (due.length) {
      onConfirm(due.map((v) => ({ group: v.group, area: v.plan.area, day: v.day, reminders: v.reminders, anchors: anchorsOf(v.event, v.day, v.plan) })));
      return;
    }
    // Se nel calendario è cambiato l'orario, le notifiche lo seguono.
    let next = tasks;
    for (const v of shown) {
      if (hidden.includes(v.group)) continue;
      next = syncAlerts(next, { group: v.group, area: v.plan.area, day: v.day, reminders: v.reminders }, removedOf(v.group)) ?? next;
    }
    if (next !== tasks) onSync(next);
  });

  const suggest = async (key: string, plan: Plan, event: ShownEvent, day: number) => {
    setAsking(event.id);
    setAiNote((n) => ({ ...n, [event.id]: "" }));
    try {
      const { area, bring, todos } = await askAI(event, day, areas);
      onPlan(key, { ...plan, area: areas[area] ? area : plan.area, bring, todos });
      setAiNote((n) => ({ ...n, [event.id]: t("Proposta dell'AI: controllala, poi attiva i promemoria.", "AI suggestion: check it, then switch the reminders on.") }));
    } catch (error) {
      setAiNote((n) => ({ ...n, [event.id]: (error as Error).message }));
    }
    setAsking("");
  };

  const editor = ({ event, day, key, plan, group, reminders }: TodayEvent) => {
        const set = (patch: Partial<Plan>) => {
          const next = { ...plan, ...patch };
          onPlan(key, next);
          // Se i promemoria sono già attivi, seguono subito le modifiche.
          if (added.includes(group)) onConfirm([{ group, area: next.area, day, reminders: planReminders(event, day, next), anchors: anchorsOf(event, day, next) }]);
        };
        const change = (id: string, patch: NonNullable<Plan["changes"]>[string]) =>
          set({ changes: { ...plan.changes, [id]: { ...plan.changes?.[id], ...patch } } });
        const removed = Object.entries(plan.changes ?? {}).filter(([, c]) => c.off);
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
          <>
            <button disabled={asking === event.id} onClick={() => void suggest(key, plan, event, day)}>
              {asking === event.id ? t("Ci penso…", "Thinking…") : t("Suggerisci con l'AI", "Suggest with AI")}
            </button>
            <p className="muted" role="status">{aiNote[event.id]?.startsWith(t("Modello", "Template")) ? "" : aiNote[event.id]}</p>

            <label className="field">
              {t("Usa un modello", "Use a template")}
              <select
                value=""
                onChange={(e) => {
                  const saved = templates[e.target.value];
                  if (saved) set(applyTemplate(plan, saved));
                }}
              >
                <option value="">{t("Scegli…", "Choose…")}</option>
                {Object.keys(templates).map((k) => <option key={k} value={k}>{label(k)}</option>)}
              </select>
            </label>

            <label className="field">
              Area
              <select value={plan.area} onChange={(e) => set({ area: e.target.value as Area })}>
                {Object.entries(areas).map(([id, a]) => <option key={id} value={id}>{a.name}</option>)}
              </select>
            </label>

            <h3>{t("Cosa porti?", "What are you bringing?")}</h3>
            <ul className="plain">
              {plan.bring.map((item) => (
                <li key={item} className="entry">
                  {item}
                  <button aria-label={`${t("Togli", "Remove")} ${item}`} onClick={() => set({ bring: plan.bring.filter((b) => b !== item) })}>✕</button>
                </li>
              ))}
            </ul>
            <form className="row" onSubmit={(e) => addOnEnter(e, (text) => !plan.bring.includes(text) && set({ bring: [...plan.bring, text] }))}>
              <input name="text" aria-label={t("Aggiungi una cosa da portare", "Add something to bring")} placeholder={t("Es. coperta", "E.g. blanket")} />
              <button type="submit" style={{ flex: "none" }}>{t("Aggiungi", "Add")}</button>
            </form>

            <h3>{t("Da fare prima", "To do beforehand")}</h3>
            <ul className="plain">
              {plan.todos.map((todo) => (
                <li key={todo.text} className="entry">
                  <span>{todo.text} <small>{todo.when ? whenLabel(todo.when, todo.early) : `${todo.before} ${t("giorni prima", "days before")}${todo.time ? ` ${t("alle", "at")} ${todo.time}` : ""}`}</small></span>
                  <button aria-label={`${t("Togli", "Remove")} ${todo.text}`} onClick={() => set({ todos: plan.todos.filter((x) => x.text !== todo.text) })}>✕</button>
                </li>
              ))}
            </ul>
            <EditForm
              text=""
              day={Math.max(0, day - 7)}
              anchors={anchorsOf(event, day, plan)}
              onSave={(next) => {
                if (plan.todos.some((t) => t.text === next.text)) return;
                set({ todos: [...plan.todos, { text: next.text, before: Math.max(0, day - next.day), time: next.when ? undefined : next.time, when: next.when, early: next.early }] });
              }}
            />

            {event.time && (
              <label className="check">
                <input type="checkbox" checked={Boolean(plan.online)} onChange={(e) => set({ online: e.target.checked })} />
                {t("È online o non serve spostarsi", "Online, or no travel needed")}
              </label>
            )}

            {event.time && !plan.online && (
              <>
                <h3>{t("Come arrivare", "Getting there")}</h3>
                <div className="fields">
                  <label className="field wide">
                    {t("Dove", "Where")}
                    <input value={plan.place} onChange={(e) => set({ place: e.target.value })} placeholder={t("Indirizzo o nome del posto", "Address or place name")} />
                  </label>
                  <label className="field wide">
                    {t("Come", "How")}
                    <select value={plan.mode} onChange={(e) => set({ mode: e.target.value as Mode })}>
                      {Object.entries(modes()).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  <label className="field">
                    {t("Minuti di strada", "Travel minutes")}
                    <input type="number" min={0} value={plan.minutes} onChange={(e) => set({ minutes: Math.max(0, Number(e.target.value) || 0) })} />
                  </label>
                  <label className="field">
                    {t("Margine (min)", "Buffer (min)")}
                    <input type="number" min={0} value={plan.margin} onChange={(e) => set({ margin: Math.max(0, Number(e.target.value) || 0) })} />
                  </label>
                </div>
                {plan.place.trim() && leave && (
                  <p className="leave">
                    {t("Esci alle", "Leave at")} <b>{leave.time}</b>
                    <a className="maps" href={mapsUrl(plan.place, plan.mode)} target="_blank" rel="noreferrer noopener">{t("Controlla il percorso in Google Maps", "Check the route in Google Maps")} ↗</a>
                  </p>
                )}
              </>
            )}

            <h3>{t("Ti ricorderò", "I will remind you")}</h3>
            <ol className="timeline">
              {[...reminders].sort((a, b) => a.day - b.day).map((r) => {
                const task = tasks.find((t) => t.id === `${group}-${r.text}`);
                const text = <span className={task?.done ? "done" : undefined}>{r.text}</span>;
                const id = `${event.id}|${r.key}`;
                if (editing === id) {
                  return (
                    <li key={r.key}>
                      <EditForm
                        text={r.text}
                        day={r.day}
                        time={r.time ?? "19:00"}
                        when={r.when}
                        early={r.early}
                        anchors={anchorsOf(event, day, plan)}
                        onCancel={() => setEditing("")}
                        onSave={(next) => {
                          change(r.key, { text: next.text, before: day - next.day, time: next.time, when: next.when ?? "at", early: next.early });
                          setEditing("");
                        }}
                      />
                    </li>
                  );
                }
                return (
                  <li key={r.key} className="entry">
                    <div>
                      <small>{dayName(r.day)} · {t("ore", "at")} {r.time ?? "19:00"}</small>
                      {task ? (
                        <label className="check">
                          <input type="checkbox" checked={task.done} onChange={() => actions.onToggle(task.id)} />
                          {text}
                        </label>
                      ) : text}
                    </div>
                    <span className="tools">
                      <button aria-label={`${t("Modifica", "Edit")} ${r.text}`} onClick={() => setEditing(id)}>✎</button>
                      <button aria-label={`${t("Elimina", "Delete")} ${r.text}`} onClick={() => change(r.key, { off: true })}>✕</button>
                    </span>
                  </li>
                );
              })}
            </ol>
            {removed.length > 0 && (
              <button onClick={() => set({ changes: Object.fromEntries(Object.entries(plan.changes ?? {}).filter(([, c]) => !c.off)) })}>
                {t("Ripristina eliminati", "Restore deleted")} ({removed.length})
              </button>
            )}
            {!added.includes(group) && (
              <button className="confirm" disabled={reminders.length === 0} onClick={() => onConfirm([{ group, area: plan.area, day, reminders, anchors: anchorsOf(event, day, plan) }])}>
                {t("Attiva questi promemoria", "Switch these reminders on")}
              </button>
            )}
            <button
              onClick={() => {
                const name = window.prompt(t("Nome del modello", "Template name"), event.title)?.trim();
                if (!name) return;
                const id = titleKey(name);
                if (templates[id] && !window.confirm(t(`Il modello “${label(id)}” esiste già: sostituirlo?`, `Template “${label(id)}” already exists: replace it?`))) return;
                onTemplate(id, templateFrom(plan, day, reminders, tasks.filter((t) => t.group === group), removedOf(group)));
                setAiNote((n) => ({ ...n, [event.id]: t(`Modello “${label(id)}” salvato.`, `Template “${label(id)}” saved.`) }));
              }}
            >
              {t("Crea modello da questo evento", "Create a template from this event")}
            </button>
            <p className="muted" role="status">{aiNote[event.id]?.startsWith(t("Modello", "Template")) ? aiNote[event.id] : ""}</p>
            {added.includes(group) && (
              <button onClick={() => onDismiss(group)}>{t("Non mi servono promemoria per questo evento", "No reminders needed for this event")}</button>
            )}
          </>
        );
  };

  return (
    <>
      {(!events || message.startsWith(t("Non riesco", "I can't"))) && <button onClick={refresh}>{t("Collega Google Calendar", "Connect Google Calendar")}</button>}
      {message.startsWith(t("Non riesco", "I can't")) && <p className="muted" role="alert">{message}</p>}
      <Today items={shown} tasks={tasks} areas={areas} dayName={dayName} actions={actions} renderEditor={editor} />
      {events && <button onClick={refresh}>{t("Aggiorna dal calendario", "Refresh from calendar")}</button>}
      <p className="muted" role="status">{message.startsWith(t("Non riesco", "I can't")) ? "" : message}</p>
    </>
  );
}
