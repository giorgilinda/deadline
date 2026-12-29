"use client";

import React, { useState } from "react";
import { addDays, toISODate } from "@/lib/deadline";
import { useIsMounted } from "@/hooks/useIsMounted";
import { signIn } from "@/lib/supabase";
import { AREAS, READY_LISTS, STAGES, type Area, type Due, type Task } from "./data";
import Settings from "./Settings";
import { useSyncedState } from "./useSyncedState";
import type { AppState } from "./state";
import type { Reminder } from "./plan";
import AddDialog from "./AddDialog";
import CalendarEvents, { type Confirmation } from "./CalendarEvents";
import Schedule from "./Schedule";
import Timeline from "./Timeline";
import "./proto.css";

const TABS = ["Eventi", "Oggi", "Settimana", "Scadenze", "Liste pronte", "Lavoro", "Opzioni"] as const;
type Tab = (typeof TABS)[number];

const dayName = (day: number): string => {
  if (day === 0) return "Oggi";
  if (day === 1) return "Domani";
  const [y, m, d] = addDays(toISODate(new Date()), day).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });
};

const ICONS: Record<Tab, string> = {
  Oggi: "M4 18h16M7 14a5 5 0 0 1 10 0M12 4v3M4.5 8l2 2M19.5 8l-2 2",
  Settimana: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  Scadenze: "M6 21V4M6 5h12l-3 4 3 4H6",
  Eventi: "M12 21s7-6.2 7-12A7 7 0 0 0 5 9c0 5.800 7 12 7 12zM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  "Liste pronte": "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  Lavoro: "M4 8h16v12H4zM9 8V5h6v3M4 13h16",
  Opzioni: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
};

const title = (text: string) => (
  <header className="title">
    <div className="date" aria-hidden="true">
      <small>{new Date().toLocaleDateString("it-IT", { weekday: "short" })}</small>
      <b>{new Date().getDate()}</b>
    </div>
    <h2>{text}</h2>
  </header>
);

const color = (area: Area) => ({ "--area": AREAS[area].color }) as React.CSSProperties;

export default function Prototype() {
  const isMounted = useIsMounted();
  const [tab, setTab] = useState<Tab>("Eventi");
  const [filter, setFilter] = useState<Area | null>(null);
  const { state, update, ready, account, status } = useSyncedState();
  const { tasks, dues, jobs } = state;
  const setTasks = (next: Task[]) => update({ tasks: next });
  const setDues = (next: Due[]) => update({ dues: next });
  const setJobs = (next: AppState["jobs"]) => update({ jobs: next });
  const [eventDay, setEventDay] = useState(7);
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  if (!isMounted || !ready) return <p className="muted">Carico…</p>;

  const shown = tasks.filter((t) => !filter || t.area === filter);
  const toggle = (id: string) => setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const move = (id: string, day: number) => setTasks(tasks.map((t) => (t.id === id ? { ...t, day } : t)));

  const row = (t: Task, extra?: React.ReactNode) => (
    <li key={t.id} className="item" style={color(t.area)}>
      <label>
        <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
        <span className={t.done ? "done" : undefined}>
          {t.text}
          <small>{t.day < 0 && !t.done ? "In ritardo · " : ""}{t.time ? `${t.time} · ` : ""}{t.group}</small>
        </span>
      </label>
      {t.url && (
        <a className="maps" href={t.url} target="_blank" rel="noreferrer noopener" aria-label={`Percorso per: ${t.text}`}>
          Mappa ↗
        </a>
      )}
      {extra}
    </li>
  );

  const apply = (index: number) => {
    const list = READY_LISTS[index];
    const group = `${list.name} (${dayName(eventDay)})`;
    if (dues.some((d) => d.group === group)) return setNotice(`“${group}” c'è già.`);
    update({
      dues: [...dues, { group, area: list.area, day: eventDay }],
      tasks: [
        ...tasks,
        ...list.steps.map((s, i) => ({
          id: `${group}-${i}`, area: list.area, group, text: s.text,
          day: Math.max(0, eventDay - s.before), done: false,
        })),
      ],
    });
    setNotice(`Aggiunta “${group}”: ${list.steps.length} passi.`);
  };

  const confirmEvents = (list: Confirmation[]) => {
    // Riattivare sostituisce i promemoria del gruppo, mantenendo quelli già fatti.
    let nextTasks = tasks;
    let nextDues = dues;
    for (const { group, area, day, reminders } of list) {
      const done = new Set(nextTasks.filter((t) => t.group === group && t.done).map((t) => t.text));
      nextDues = [...nextDues.filter((d) => d.group !== group), { group, area, day }];
      nextTasks = [
        ...nextTasks.filter((t) => t.group !== group),
        ...reminders.map((r) => ({ ...r, id: `${group}-${r.text}`, area, group, done: done.has(r.text) })),
      ];
    }
    update({ dues: nextDues, tasks: nextTasks });
  };

  const today = shown.filter((t) => t.day === 0 || (t.day < 0 && !t.done)).sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
  const tomorrow = shown.filter((t) => t.day === 1);

  return (
    <div className="proto">
      <nav aria-label="Schermate" className="tabs">
        {TABS.map((name) => (
          <button key={name} aria-current={tab === name ? "page" : undefined} onClick={() => setTab(name)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
            <span>{name}</span>
          </button>
        ))}
      </nav>

      {(tab === "Oggi" || tab === "Settimana" || tab === "Scadenze") && (
        <div className="chips">
          {(Object.keys(AREAS) as Area[]).map((a) => (
            <button key={a} style={color(a)} aria-pressed={filter === a} onClick={() => setFilter(filter === a ? null : a)}>
              {AREAS[a].name}
            </button>
          ))}
        </div>
      )}

      <div hidden={tab !== "Eventi"} className="proto">
        {account ? (
          <CalendarEvents
            plans={state.plans ?? {}}
            onPlan={(id, plan) => update({ plans: { ...state.plans, [id]: plan } })}
            dayName={dayName}
            added={dues.map((d) => d.group)}
            tasks={tasks}
            onToggle={toggle}
            onConfirm={confirmEvents}
          />
        ) : (
          <>
            <p className="muted">Accedi con Google per vedere gli eventi del tuo calendario.</p>
            <button onClick={() => void signIn()}>Accedi con Google</button>
            {status.startsWith("Accesso") && <p role="alert">{status}</p>}
          </>
        )}
      </div>

      {tab === "Oggi" && (
        <div className="today">
          <div>
          <header className="hero">
            <div className="date" aria-hidden="true">
              <small>{new Date().toLocaleDateString("it-IT", { weekday: "short" })}</small>
              <b>{new Date().getDate()}</b>
            </div>
            <div>
              <h2>Oggi</h2>
              <p className="muted">{today.filter((t) => t.done).length} di {today.length} fatte</p>
              <progress aria-label="Avanzamento di oggi" value={today.filter((t) => t.done).length} max={today.length || 1} />
            </div>
          </header>
          <ul>{today.map((t) => row(t, <button onClick={() => move(t.id, 1)}>Domani</button>))}</ul>
          {today.length === 0 && <p className="muted">Niente per oggi.</p>}
          {tomorrow.length > 0 && (
            <>
              <h3>Da preparare stasera per domani</h3>
              <ul>{tomorrow.map((t) => row(t))}</ul>
            </>
          )}
          </div>
          <Schedule tasks={today} />
        </div>
      )}

      {tab === "Settimana" && (
        <>
          {title("Settimana")}
          <p className="muted">Trascina un passo su un altro giorno, o scegli il giorno dal menu.</p>
          <div className="week">
          {Array.from({ length: 7 }, (_, day) => (
            <section
              key={day}
              className="day"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => move(e.dataTransfer.getData("text/plain"), day)}
            >
              <h3>{dayName(day)}</h3>
              <ul>
                {shown.filter((t) => t.day === day).map((t) => (
                  <li key={t.id} className="item" style={color(t.area)} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}>
                    <span className={t.done ? "done" : undefined}>{t.text}<small>{t.group}</small></span>
                    <select aria-label={`Giorno di: ${t.text}`} value={day} onChange={(e) => move(t.id, Number(e.target.value))}>
                      {Array.from({ length: 7 }, (_, d) => <option key={d} value={d}>{dayName(d)}</option>)}
                    </select>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          </div>
        </>
      )}

      {tab === "Scadenze" && (
        <>
          {title("Scadenze")}
          <Timeline
            dues={dues.filter((d) => d.day >= 0 && (!filter || d.area === filter))}
            dayName={dayName}
            onPick={(group) => {
              setOpen(group);
              setTimeout(() => document.getElementById(`due-${group}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
            }}
          />
          <h3>Prossime</h3>
          {dues.filter((d) => !filter || d.area === filter).sort((a, b) => a.day - b.day).map((d) => {
            const steps = tasks.filter((t) => t.group === d.group);
            const done = steps.filter((t) => t.done).length;
            return (
              <details
                key={d.group}
                id={`due-${d.group}`}
                className="due"
                style={color(d.area)}
                open={open === d.group}
                onToggle={(e) => {
                  const isOpen = e.currentTarget.open;
                  setOpen((current) => (isOpen ? d.group : current === d.group ? null : current));
                }}
              >
                <summary>
                  <b>{d.day}</b><small>giorni</small>
                  <span>
                    {d.group}
                    <small>{AREAS[d.area].name} · {dayName(d.day)} · {done}/{steps.length} passi</small>
                    <progress value={done} max={steps.length || 1} />
                  </span>
                </summary>
                <ul>{steps.map((t) => row(t, <small>{dayName(t.day)}</small>))}</ul>
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const input = e.currentTarget.elements.namedItem("step") as HTMLInputElement;
                    const text = input.value.trim();
                    if (!text) return;
                    setTasks([...tasks, { id: `${d.group}-${Date.now()}`, area: d.area, group: d.group, text, day: d.day, done: false }]);
                    input.value = "";
                  }}
                >
                  <input name="step" aria-label={`Nuovo passo per ${d.group}`} placeholder="Aggiungi un passo" />
                  <button type="submit" style={{ flex: "none" }}>Aggiungi</button>
                </form>
              </details>
            );
          })}
        </>
      )}

      {tab === "Liste pronte" && (
        <>
          <h2>Liste pronte</h2>
          <label className="field">
            L&apos;evento è
            <select value={eventDay} onChange={(e) => setEventDay(Number(e.target.value))}>
              {[2, 3, 7, 14, 30, 60].map((d) => <option key={d} value={d}>fra {d} giorni ({dayName(d)})</option>)}
            </select>
          </label>
          <p role="status">{notice}</p>
          {READY_LISTS.map((list, i) => (
            <section key={list.name} className="due" style={color(list.area)}>
              <h3>{list.name}</h3>
              <ul className="plain">
                {list.steps.map((s) => <li key={s.text}>{s.text} <small>{s.before} {s.before === 1 ? "giorno" : "giorni"} prima</small></li>)}
              </ul>
              <button onClick={() => apply(i)}>Usa questa lista</button>
            </section>
          ))}
        </>
      )}

      {tab === "Lavoro" && (
        <>
          <h2>Cerco lavoro</h2>
          {STAGES.map((stage, s) => (
            <section key={stage} className="day">
              <h3>{stage} <small>{jobs.filter((j) => j.stage === s).length}</small></h3>
              <ul>
                {jobs.filter((j) => j.stage === s).map((j) => (
                  <li key={j.id} className="item" style={color("lavoro")}>
                    <span>{j.company} · {j.role}<small>{j.next} · {dayName(j.day)}</small></span>
                    {s < STAGES.length - 1 && (
                      <button onClick={() => setJobs(jobs.map((x) => (x.id === j.id ? { ...x, stage: s + 1 } : x)))}>
                        Avanti
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      <div hidden={tab !== "Opzioni"} className="proto">
        <Settings account={account} status={status} />
      </div>

      <AddDialog
        onTask={(task) => {
          // Oltre la settimana l'attività diventa anche una scadenza, per non perderla.
          const later = task.day > 6;
          setTasks([...tasks, { ...task, id: `mia-${Date.now()}`, group: later ? task.text : "Aggiunta da me", done: false }]);
          if (later && !dues.some((d) => d.group === task.text)) setDues([...dues, { group: task.text, area: task.area, day: task.day }]);
          setFilter(null);
          setTab(later ? "Scadenze" : task.day === 0 ? "Oggi" : "Settimana");
        }}
        onDue={(due) => {
          if (!dues.some((d) => d.group === due.group)) setDues([...dues, due]);
          setFilter(null);
          setTab("Scadenze");
        }}
      />
    </div>
  );
}
