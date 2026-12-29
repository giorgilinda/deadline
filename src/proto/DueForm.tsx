import React from "react";
import { addDays, toISODate } from "@/lib/deadline";
import type { Due } from "./data";

interface Props {
  due: Due;
  onSave: (group: string, day: number) => void;
  onCancel: () => void;
}

/** Nome e data di una scadenza. La data nel calendario Google non cambia. */
export default function DueForm({ due, onSave, onCancel }: Props) {
  const today = toISODate(new Date());
  return (
    <form
      className="edit"
      onSubmit={(e) => {
        e.preventDefault();
        const value = (name: string) => (e.currentTarget.elements.namedItem(name) as HTMLInputElement).value.trim();
        if (!value("group") || !value("date")) return;
        onSave(value("group"), Math.max(0, Math.round((Date.parse(value("date")) - Date.parse(today)) / 86_400_000)));
      }}
    >
      <input name="group" aria-label="Nome della scadenza" defaultValue={due.group} required />
      <input name="date" type="date" aria-label="Data della scadenza" min={today} defaultValue={addDays(today, Math.max(0, due.day))} required />
      <div className="row">
        <button type="submit">Salva</button>
        <button type="button" onClick={onCancel}>Annulla</button>
      </div>
    </form>
  );
}
