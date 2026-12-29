import React from "react";
import { addDays, toISODate } from "@/lib/deadline";

interface Props {
  text: string;
  /** Giorni da oggi. */
  day: number;
  time?: string;
  onSave: (next: { text: string; day: number; time?: string }) => void;
  onCancel: () => void;
}

/** Modifica di un promemoria: testo, giorno e ora. */
export default function EditForm({ text, day, time, onSave, onCancel }: Props) {
  const today = toISODate(new Date());
  return (
    <form
      className="edit"
      onSubmit={(e) => {
        e.preventDefault();
        const value = (name: string) => (e.currentTarget.elements.namedItem(name) as HTMLInputElement).value.trim();
        const date = value("date");
        if (!value("text") || !date) return;
        onSave({ text: value("text"), day: Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000)), time: value("time") || undefined });
      }}
    >
      <input name="text" aria-label="Testo" defaultValue={text} required />
      <div className="row">
        <input name="date" type="date" aria-label="Giorno" min={today} defaultValue={addDays(today, Math.max(0, day))} required />
        <input name="time" type="time" aria-label="Ora" defaultValue={time} />
      </div>
      <div className="row">
        <button type="submit">Salva</button>
        <button type="button" onClick={onCancel}>Annulla</button>
      </div>
    </form>
  );
}
