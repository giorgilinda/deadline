import React, { useState } from "react";
import type { ShownEvent } from "@/lib/calendar";
import { areaInfo, type Areas, type Task } from "./data";
import type { Plan } from "./plan";
import { leaveAt, mapsUrl } from "./travel";

export interface TodayEvent {
  event: ShownEvent;
  day: number;
  plan: Plan;
  group: string;
}

interface Props {
  items: TodayEvent[];
  tasks: Task[];
  areas: Areas;
  dayName: (day: number) => string;
  onToggle: (id: string) => void;
  onTomorrow: (id: string) => void;
}

const PACKED = "deadline-packed";
const readPacked = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(PACKED) ?? "[]") as string[];
  } catch {
    return [];
  }
};

/** "Esci alle …" e "Alle …" sono avvisi, non cose da spuntare. */
const isStep = (t: Task) => t.key !== "leave" && t.key !== "soon";

/** La schermata principale: il prossimo impegno, cosa preparare oggi e le tappe di ogni evento. */
export default function Today({ items, tasks, areas, dayName, onToggle, onTomorrow }: Props) {
  // ponytail: le cose già messe in borsa restano su questo dispositivo; da sincronizzare se serve.
  const [packed, setPacked] = useState<string[]>(readPacked);
  const pack = (id: string) => {
    const next = packed.includes(id) ? packed.filter((p) => p !== id) : [...packed, id];
    setPacked(next);
    localStorage.setItem(PACKED, JSON.stringify(next));
  };

  const now = new Date().toTimeString().slice(0, 5);
  const upcoming = items.filter((i) => i.day > 0 || !i.event.time || i.event.time >= now);
  const next = upcoming.find((i) => i.day === 0 && i.event.time) ?? upcoming[0];
  const due = (t: Task) => t.day === 0 || (t.day < 0 && !t.done);
  const todo = tasks.filter((t) => due(t) && isStep(t));
  const later = upcoming.filter((i) => i !== next);

  const step = (t: Task, note: string, extra?: React.ReactNode) => (
    <li key={t.id} className={due(t) ? "step is-today" : "step"}>
      <label>
        <input type="checkbox" checked={t.done} onChange={() => onToggle(t.id)} />
        <span className={t.done ? "done" : undefined}>{t.text}<small>{note}</small></span>
      </label>
      {extra}
    </li>
  );

  const bag = (i: TodayEvent) => i.plan.bring.length > 0 && (
    <div className="bag" aria-label="Da portare">
      {i.plan.bring.map((b) => {
        const id = `${i.group}:${b}`;
        return <button key={b} aria-pressed={packed.includes(id)} onClick={() => pack(id)}>{packed.includes(id) ? "✓ " : ""}{b}</button>;
      })}
    </div>
  );

  const leaving = (i: TodayEvent) =>
    i.event.time && i.plan.place.trim() && !i.plan.online ? leaveAt(i.event.time, i.plan.minutes + i.plan.margin) : null;

  const route = (i: TodayEvent) => i.plan.place.trim() && !i.plan.online && (
    <a className="route" href={mapsUrl(i.plan.place, i.plan.mode)} target="_blank" rel="noreferrer noopener">
      <span>📍 {i.plan.place}<small>{i.plan.minutes} min di strada previsti</small></span>
      <b>Percorso ↗</b>
    </a>
  );

  const stages = (i: TodayEvent) => {
    const steps = tasks.filter((t) => t.group === i.group && isStep(t)).sort((a, b) => a.day - b.day);
    const leave = leaving(i);
    return (
      <ul className="stages">
        {steps.map((t) => step(t, dayName(t.day)))}
        {leave && <li className="step"><span>Uscire alle {leave.time}<small>{dayName(Math.max(0, i.day + leave.dayShift))}</small></span></li>}
        {steps.length === 0 && !leave && <li className="step"><span className="muted">Niente da preparare.</span></li>}
      </ul>
    );
  };

  const card = (i: TodayEvent) => (
    <details key={i.event.id} className="event" style={{ "--area": areaInfo(areas, i.plan.area).color } as React.CSSProperties}>
      <summary>
        {i.event.title}
        <small>{dayName(i.day)}{i.event.time ? ` · ${i.event.time}` : ""}</small>
      </summary>
      {stages(i)}
      {bag(i)}
      {route(i)}
    </details>
  );

  const leave = next && leaving(next);
  return (
    <>
      {next && (
        <section className="next" aria-label="Prossimo impegno">
          <small>Prossimo impegno · {dayName(next.day)}</small>
          <h2>{next.event.title}</h2>
          {leave ? (
            <>
              <p className="big">Esci alle {leave.time}</p>
              <p>appuntamento alle {next.event.time}</p>
            </>
          ) : (
            next.event.time && <p className="big">Alle {next.event.time}</p>
          )}
          {route(next)}
          {bag(next)}
          <details>
            <summary>Tappe</summary>
            {stages(next)}
          </details>
        </section>
      )}

      <h3>Oggi da fare</h3>
      {todo.length === 0 && <p className="muted">Niente da preparare oggi.</p>}
      <ul>
        {todo.map((t) => step(t, `${t.day < 0 ? "In ritardo · " : ""}${t.time ? `${t.time} · ` : ""}${t.group}`, !t.done && (
          <button onClick={() => onTomorrow(t.id)}>Domani</button>
        )))}
      </ul>

      {later.length > 0 && (
        <>
          <h3>In arrivo <small>tocca un evento per le tappe</small></h3>
          {later.slice(0, 8).map(card)}
        </>
      )}
    </>
  );
}
