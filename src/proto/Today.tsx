import React, { useState } from "react";
import type { ShownEvent } from "@/lib/calendar";
import { areaInfo, type Areas, type Task } from "./data";
import EditForm, { type Edited } from "./EditForm";
import { anchorsOf, type Plan, type Reminder } from "./plan";
import { leaveAt, mapsUrl, whenLabel } from "./travel";

export interface TodayEvent {
  event: ShownEvent;
  day: number;
  key: string;
  plan: Plan;
  group: string;
  reminders: Reminder[];
}

export interface TaskActions {
  onToggle: (id: string) => void;
  onTomorrow: (id: string) => void;
  onEdit: (id: string, next: Edited) => void;
  onDelete: (task: Task) => void;
}

interface Props {
  items: TodayEvent[];
  tasks: Task[];
  areas: Areas;
  dayName: (day: number) => string;
  actions: TaskActions;
  /** Tutte le modifiche di un evento: cosa portare, percorso, promemoria, modelli, AI. */
  renderEditor?: (item: TodayEvent) => React.ReactNode;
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

const inDays = (day: number) => (day === 0 ? "Oggi" : day === 1 ? "Domani" : `Fra ${day} giorni`);

/** La schermata principale: cosa fare oggi, il prossimo impegno e le tappe di ogni evento. */
export default function Today({ items, tasks, areas, dayName, actions, renderEditor }: Props) {
  // ponytail: le cose già messe in borsa restano su questo dispositivo; da sincronizzare se serve.
  const [packed, setPacked] = useState<string[]>(readPacked);
  const [editingTask, setEditingTask] = useState("");
  const [editingEvent, setEditingEvent] = useState("");
  const [all, setAll] = useState(false);
  const pack = (id: string) => {
    const next = packed.includes(id) ? packed.filter((p) => p !== id) : [...packed, id];
    setPacked(next);
    localStorage.setItem(PACKED, JSON.stringify(next));
  };

  const now = new Date().toTimeString().slice(0, 5);
  const upcoming = items.filter((i) => i.day > 0 || !i.event.time || i.event.time >= now);
  const next = upcoming.find((i) => i.day === 0 && i.event.time) ?? upcoming[0];
  const due = (t: Task) => t.day === 0 || (t.day < 0 && !t.done);
  // Prima gli arretrati, poi per orario; senza orario in fondo.
  const todo = tasks.filter((t) => due(t) && isStep(t)).sort((a, b) => a.day - b.day || (a.time ?? "99").localeCompare(b.time ?? "99"));
  const later = upcoming.filter((i) => i !== next);
  // Ciò che non appartiene a un evento in elenco: le cose aggiunte a mano.
  const groups = new Set(items.map((i) => i.group));
  const other = tasks.filter((t) => t.day > 0 && isStep(t) && !groups.has(t.group));

  const anchorsFor = (group: string) => {
    const item = items.find((i) => i.group === group);
    return item && anchorsOf(item.event, item.day, item.plan);
  };

  const step = (t: Task, note: string, extra?: React.ReactNode) =>
    editingTask === t.id ? (
      <li key={t.id}>
        <EditForm
          text={t.text}
          day={t.day}
          time={t.time}
          when={t.when}
          early={t.early}
          anchors={anchorsFor(t.group)}
          onCancel={() => setEditingTask("")}
          onSave={(value) => {
            actions.onEdit(t.id, value);
            setEditingTask("");
          }}
        />
      </li>
    ) : (
      <li key={t.id} className={due(t) ? "step is-today" : "step"}>
        <label>
          <input type="checkbox" checked={t.done} onChange={() => actions.onToggle(t.id)} />
          <span className={t.done ? "done" : undefined}>{t.text}<small>{note}{t.when ? ` · ${whenLabel(t.when, t.early)}` : ""}</small></span>
        </label>
        <span className="tools">
          {extra}
          <button aria-label={`Modifica ${t.text}`} onClick={() => setEditingTask(t.id)}>✎</button>
          <button aria-label={`Elimina ${t.text}`} onClick={() => actions.onDelete(t)}>✕</button>
        </span>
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
        {steps.map((t) => step(t, `${dayName(t.day)}${t.time ? ` · ${t.time}` : ""}`))}
        {leave && <li className="step"><span>Uscire alle {leave.time}<small>{dayName(Math.max(0, i.day + leave.dayShift))}</small></span></li>}
        {steps.length === 0 && !leave && <li className="step"><span className="muted">Niente da preparare.</span></li>}
      </ul>
    );
  };

  const edit = (i: TodayEvent) => renderEditor && (
    <>
      <button aria-expanded={editingEvent === i.group} onClick={() => setEditingEvent(editingEvent === i.group ? "" : i.group)}>
        {editingEvent === i.group ? "Chiudi le modifiche" : "✎ Modifica evento"}
      </button>
      {editingEvent === i.group && <div className="editor">{renderEditor(i)}</div>}
    </>
  );

  const card = (i: TodayEvent) => (
    <details key={i.event.id} className="event" style={{ "--area": areaInfo(areas, i.plan.area).color } as React.CSSProperties}>
      <summary>
        {i.event.title}
        <small>{inDays(i.day)} · {dayName(i.day)}{i.event.time ? ` · ${i.event.time}` : ""}</small>
      </summary>
      {stages(i)}
      {bag(i)}
      {route(i)}
      {edit(i)}
    </details>
  );

  // Eventi e cose aggiunte da te in un solo elenco, in ordine di data e ora.
  const coming = [
    ...later.map((i) => ({ day: i.day, time: i.event.time ?? "", node: () => card(i) })),
    ...other.map((t) => ({
      day: t.day,
      time: t.time ?? "99",
      node: () => (
        <ul key={t.id} className="own" style={{ "--area": areaInfo(areas, t.area).color } as React.CSSProperties}>
          {step(t, `${inDays(t.day)} · ${dayName(t.day)}${t.time ? ` · ${t.time}` : ""}`)}
        </ul>
      ),
    })),
  ].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
  const leave = next && leaving(next);
  const hero = next && (
    <section className="next" aria-label="Prossimo impegno">
      <small>Prossimo impegno</small>
      <h2>{next.event.title}</h2>
      {next.day === 0 ? (
        <>
          {leave ? <p className="big">Esci alle {leave.time}</p> : next.event.time && <p className="big">Alle {next.event.time}</p>}
          {leave && <p>appuntamento alle {next.event.time}</p>}
        </>
      ) : (
        // Non è oggi: il giorno va detto prima e più grande dell'ora.
        <>
          <p className="big">{inDays(next.day)}</p>
          <p>
            {next.day > 1 ? `${dayName(next.day)} · ` : ""}{next.event.time ? `alle ${next.event.time}` : "tutto il giorno"}
            {leave ? ` · uscire alle ${leave.time}` : ""}
          </p>
        </>
      )}
      {route(next)}
      {bag(next)}
      <details>
        <summary>Tappe e modifiche</summary>
        {stages(next)}
        {edit(next)}
      </details>
    </section>
  );

  return (
    <>
      {next?.day === 0 && hero}

      <h3>Da fare oggi</h3>
      {todo.length === 0 && <p className="muted">Niente da preparare oggi.</p>}
      <ul>
        {todo.map((t) => step(t, `${t.day < 0 ? "In ritardo · " : ""}${t.time ? `${t.time} · ` : ""}${t.group}`, !t.done && (
          <button onClick={() => actions.onTomorrow(t.id)}>Domani</button>
        )))}
      </ul>

      {next && next.day > 0 && hero}

      {coming.length > 0 && (
        <>
          <h3>In arrivo <small>tocca un evento per le tappe</small></h3>
          {(all ? coming : coming.slice(0, 8)).map((c) => c.node())}
          {!all && coming.length > 8 && <button onClick={() => setAll(true)}>Mostra tutti ({coming.length})</button>}
        </>
      )}
    </>
  );
}
