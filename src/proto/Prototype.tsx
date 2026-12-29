"use client";

import React, { useState } from "react";
import { addDays, toISODate } from "@/lib/deadline";
import { useIsMounted } from "@/hooks/useIsMounted";
import { signIn } from "@/lib/supabase";
import Areas from "./Areas";
import { areaInfo, DEFAULT_AREAS, knownArea, READY_LISTS, type Area, type Due, type Task } from "./data";
import EditForm from "./EditForm";
import Settings from "./Settings";
import Templates from "./Templates";
import { useSyncedState } from "./useSyncedState";
import type { Reminder } from "./plan";
import AddDialog from "./AddDialog";
import CalendarEvents, { type Confirmation } from "./CalendarEvents";
import Schedule from "./Schedule";
import Timeline from "./Timeline";
import "./proto.css";

const TABS = ["Eventi", "Oggi", "Settimana", "Scadenze", "Liste pronte", "Opzioni"] as const;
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

export default function Prototype() {
  const isMounted = useIsMounted();
  const [tab, setTab] = useState<Tab>(() => {
    // Le scorciatoie dell'icona aprono direttamente una schermata.
    const wanted = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("scheda");
    return TABS.find((name) => name === wanted) ?? "Eventi";
  });
  const [filter, setFilter] = useState<Area | null>(null);
  const { state, update, ready, account, status } = useSyncedState();
  const { tasks, dues } = state;
  const areas = state.areas ?? DEFAULT_AREAS;
  const color = (area: Area) => ({ "--area": areaInfo(areas, area).color }) as React.CSSProperties;
  const setTasks = (next: Task[]) => update({ tasks: next });
  const setDues = (next: Due[]) => update({ dues: next });
  const [eventDay, setEventDay] = useState(7);
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState("");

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
    const area = knownArea(areas, list.area);
    if (dues.some((d) => d.group === group)) return setNotice(`“${group}” c'è già.`);
    update({
      dues: [...dues, { group, area, day: eventDay }],
      tasks: [
        ...tasks,
        ...list.steps.map((s, i) => ({
          id: `${group}-${i}`, area, group, text: s.text,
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
      const done = new Set(nextTasks.filter((t) => t.group === group && t.done).flatMap((t) => [t.text, t.key]));
      // I passi aggiunti a mano (id con l'orario) restano.
      const manual = (t: Task) => !t.key && /-\d{13}$/.test(t.id);
      nextDues = [...nextDues.filter((d) => d.group !== group), { group, area, day }];
      nextTasks = [
        ...nextTasks.filter((t) => t.group !== group || manual(t)),
        ...reminders.map((r) => ({ ...r, id: `${group}-${r.text}`, area, group, done: done.has(r.key) || done.has(r.text) })),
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
          {Object.keys(areas).map((a) => (
            <button key={a} style={color(a)} aria-pressed={filter === a} onClick={() => setFilter(filter === a ? null : a)}>
              {areas[a].name}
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
            areas={areas}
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
          <Schedule tasks={today} areas={areas} />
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
            areas={areas}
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
                    <small>{areaInfo(areas, d.area).name} · {dayName(d.day)} · {done}/{steps.length} passi</small>
                    <progress value={done} max={steps.length || 1} />
                  </span>
                </summary>
                <ul>
                  {steps.map((t) => editing === t.id ? (
                    <li key={t.id}>
                      <EditForm
                        text={t.text}
                        day={t.day}
                        time={t.time}
                        onCancel={() => setEditing("")}
                        onSave={(next) => {
                          setTasks(tasks.map((x) => (x.id === t.id ? { ...x, ...next } : x)));
                          setEditing("");
                        }}
                      />
                    </li>
                  ) : row(t, (
                    <span className="tools">
                      <small>{dayName(t.day)}</small>
                      {/* I promemoria di un evento si cambiano dalla schermata Eventi. */}
                      {!t.key && (
                        <>
                          <button aria-label={`Modifica ${t.text}`} onClick={() => setEditing(t.id)}>✎</button>
                          <button aria-label={`Elimina ${t.text}`} onClick={() => setTasks(tasks.filter((x) => x.id !== t.id))}>✕</button>
                        </>
                      )}
                    </span>
                  )))}
                </ul>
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

      <div hidden={tab !== "Opzioni"} className="proto">
        <Settings account={account} status={status} />
        <Templates plans={state.plans ?? {}} areas={areas} onChange={(plans) => update({ plans })} />
        <Areas
          areas={areas}
          onChange={(id, info) => update({ areas: { ...areas, [id]: info } })}
          onRemove={(id) => {
            const rest = Object.fromEntries(Object.entries(areas).filter(([key]) => key !== id));
            const target = Object.keys(rest)[0];
            if (!window.confirm(`Eliminare “${areas[id].name}”? Ciò che contiene passa in “${rest[target].name}”.`)) return;
            const moved = <T extends { area: Area }>(x: T): T => (x.area === id ? { ...x, area: target } : x);
            update({
              areas: rest,
              tasks: tasks.map(moved),
              dues: dues.map(moved),
              plans: Object.fromEntries(Object.entries(state.plans ?? {}).map(([key, plan]) => [key, moved(plan)])),
            });
            setFilter(null);
          }}
        />
      </div>

      <AddDialog
        areas={areas}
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
