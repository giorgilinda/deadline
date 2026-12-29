import React, { useRef, useState } from "react";
import { toISODate } from "@/lib/deadline";
import { knownArea, type Area, type Areas, type Task } from "./data";

import { t } from "./i18n";

interface Props {
  areas: Areas;
  onTask: (task: Pick<Task, "text" | "area" | "day" | "time">) => void;
}

/** Pulsante "Aggiungi": una cosa da ricordare, con giorno e (se serve) ora. */
export default function AddDialog({ areas, onTask }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const today = toISODate(new Date());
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
    onTask({ text: name, area, day, time: time || undefined });
    setText("");
    setTime("");
    ref.current?.close();
  };

  return (
    <>
      <button className="add" onClick={() => ref.current?.showModal()}>+ {t("Aggiungi", "Add")}</button>
      <dialog ref={ref} className="addbox" aria-label={t("Aggiungi", "Add")}>
        <form onSubmit={submit}>
          <div className="row">
            <b>{t("Ricordami", "Remind me")}</b>
            <button type="button" aria-label={t("Chiudi", "Close")} style={{ flex: "none" }} onClick={() => ref.current?.close()}>✕</button>
          </div>
          <input aria-label={t("Nome", "Name")} placeholder={t("Che cosa?", "What?")} value={text} onChange={(e) => setText(e.target.value)} required />
          <select aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)}>
            {Object.entries(areas).map(([id, a]) => <option key={id} value={id}>{a.name}</option>)}
          </select>
          <div className="row">
            <input type="date" aria-label={t("Giorno", "Day")} min={today} value={date} onChange={(e) => setDate(e.target.value)} />
            <input type="time" aria-label={t("Ora (facoltativa)", "Time (optional)")} value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <button type="submit">{t("Aggiungi", "Add")}</button>
        </form>
      </dialog>
    </>
  );
}
