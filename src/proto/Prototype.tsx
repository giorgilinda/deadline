"use client";

import React, { useState } from "react";
import { addDays, toISODate } from "@/lib/deadline";
import { useIsMounted } from "@/hooks/useIsMounted";
import { AREAS, DUES, JOBS, READY_LISTS, STAGES, TASKS, type Area, type Due, type Task } from "./data";
import Events, { type Reminder } from "./Events";
import "./proto.css";

const TABS = ["Eventi", "Oggi", "Settimana", "Scadenze", "Liste pronte", "Lavoro"] as const;
type Tab = (typeof TABS)[number];

const dayName = (day: number): string => {
  if (day === 0) return "Oggi";
  if (day === 1) return "Domani";
  const [y, m, d] = addDays(toISODate(new Date()), day).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });
};

const color = (area: Area) => ({ "--area": AREAS[area].color }) as React.CSSProperties;

export default function Prototype() {
  const isMounted = useIsMounted();
  const [tab, setTab] = useState<Tab>("Eventi");
  const [filter, setFilter] = useState<Area | null>(null);
  const [tasks, setTasks] = useState<Task[]>(TASKS);
  const [dues, setDues] = useState<Due[]>(DUES);
  const [jobs, setJobs] = useState(JOBS);
  const [eventDay, setEventDay] = useState(7);
  const [notice, setNotice] = useState("");

  if (!isMounted) return <p className="muted">Carico…</p>;

  const shown = tasks.filter((t) => !filter || t.area === filter);
  const toggle = (id: string) => setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const move = (id: string, day: number) => setTasks(tasks.map((t) => (t.id === id ? { ...t, day } : t)));

  const row = (t: Task, extra?: React.ReactNode) => (
    <li key={t.id} className="item" style={color(t.area)}>
      <label>
        <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
        <span className={t.done ? "done" : undefined}>
          {t.text}
          <small>{t.group}</small>
        </span>
      </label>
      {extra}
    </li>
  );

  const apply = (index: number) => {
    const list = READY_LISTS[index];
    const group = `${list.name} (${dayName(eventDay)})`;
    if (dues.some((d) => d.group === group)) return setNotice(`“${group}” c'è già.`);
    setDues([...dues, { group, area: list.area, day: eventDay }]);
    setTasks([
      ...tasks,
      ...list.steps.map((s, i) => ({
        id: `${group}-${i}`, area: list.area, group, text: s.text,
        day: Math.max(0, eventDay - s.before), done: false,
      })),
    ]);
    setNotice(`Aggiunta “${group}”: ${list.steps.length} passi.`);
  };

  // Primo venerdì ad almeno 5 giorni da oggi, per avere tempo di prepararsi.
  const fridayDay = ((5 - new Date().getDay() + 7 - 5) % 7) + 5;

  const confirmEvent = (group: string, area: Area, day: number, reminders: Reminder[]) => {
    setDues([...dues, { group, area, day }]);
    setTasks([
      ...tasks,
      ...reminders.map((r, i) => ({ id: `${group}-${i}`, area, group, text: r.text, day: r.day, done: false })),
    ]);
  };

  const today = shown.filter((t) => t.day === 0);
  const tomorrow = shown.filter((t) => t.day === 1);

  return (
    <div className="proto">
      <p className="banner">Prototipo con dati di esempio: ricaricando la pagina si azzera tutto.</p>

      <nav aria-label="Schermate" className="tabs">
        {TABS.map((name) => (
          <button key={name} aria-current={tab === name ? "page" : undefined} onClick={() => setTab(name)}>
            {name}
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
        <Events fridayDay={fridayDay} dayName={dayName} added={dues.map((d) => d.group)} onConfirm={confirmEvent} />
      </div>

      {tab === "Oggi" && (
        <>
          <h2>Oggi <small>{today.filter((t) => t.done).length} di {today.length} fatte</small></h2>
          <ul>{today.map((t) => row(t, <button onClick={() => move(t.id, 1)}>Domani</button>))}</ul>
          {today.length === 0 && <p className="muted">Niente per oggi.</p>}
          {tomorrow.length > 0 && (
            <>
              <h3>Da preparare stasera per domani</h3>
              <ul>{tomorrow.map((t) => row(t))}</ul>
            </>
          )}
        </>
      )}

      {tab === "Settimana" && (
        <>
          <h2>Settimana</h2>
          <p className="muted">Trascina un passo su un altro giorno, o scegli il giorno dal menu.</p>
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
        </>
      )}

      {tab === "Scadenze" && (
        <>
          <h2>Scadenze</h2>
          {dues.filter((d) => !filter || d.area === filter).sort((a, b) => a.day - b.day).map((d) => {
            const steps = tasks.filter((t) => t.group === d.group);
            const done = steps.filter((t) => t.done).length;
            return (
              <details key={d.group} className="due" style={color(d.area)}>
                <summary>
                  <b>{d.day}</b><small>giorni</small>
                  <span>
                    {d.group}
                    <small>{AREAS[d.area].name} · {dayName(d.day)} · {done}/{steps.length} passi</small>
                    <progress value={done} max={steps.length || 1} />
                  </span>
                </summary>
                <ul>{steps.map((t) => row(t, <small>{dayName(t.day)}</small>))}</ul>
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
    </div>
  );
}
