import React, { useRef, useState } from "react";
import { toISODate } from "@/lib/deadline";
import { knownArea, type Area, type Areas, type Due, type Task } from "./data";

interface Props {
  areas: Areas;
  onTask: (task: Pick<Task, "text" | "area" | "day" | "time">) => void;
  onDue: (due: Due) => void;
}

/** Pulsante "Aggiungi" con la finestra per una nuova attività o scadenza. */
export default function AddDialog({ areas, onTask, onDue }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const today = toISODate(new Date());
  const [kind, setKind] = useState<"task" | "due">("task");
  const [text, setText] = useState("");
  const [chosen, setArea] = useState<Area>("bambini");
  const area = knownArea(areas, chosen);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = text.trim();
    if (!name) return;
    const day = Math.max(0, Math.round((Date.parse(date || today) - Date.parse(today)) / 86_400_000));
    if (kind === "task") onTask({ text: name, area, day, time: time || undefined });
    else onDue({ group: name, area, day });
    setText("");
    setTime("");
    ref.current?.close();
  };

  return (
    <>
      <button className="add" onClick={() => ref.current?.showModal()}>+ Aggiungi</button>
      <dialog ref={ref} className="addbox" aria-label="Aggiungi">
        <form onSubmit={submit}>
          <div className="row">
            <button type="button" aria-pressed={kind === "task"} onClick={() => setKind("task")}>Attività</button>
            <button type="button" aria-pressed={kind === "due"} onClick={() => setKind("due")}>Scadenza</button>
            <button type="button" aria-label="Chiudi" style={{ flex: "none" }} onClick={() => ref.current?.close()}>✕</button>
          </div>
          <input aria-label="Nome" placeholder={kind === "task" ? "Cosa devi fare?" : "Che cosa scade?"} value={text} onChange={(e) => setText(e.target.value)} required />
          <select aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)}>
            {Object.entries(areas).map(([id, a]) => <option key={id} value={id}>{a.name}</option>)}
          </select>
          <div className="row">
            <input type="date" aria-label="Giorno" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
            {kind === "task" && <input type="time" aria-label="Ora (facoltativa)" value={time} onChange={(e) => setTime(e.target.value)} />}
          </div>
          <button type="submit">{kind === "task" ? "Aggiungi attività" : "Aggiungi scadenza"}</button>
        </form>
      </dialog>
    </>
  );
}
