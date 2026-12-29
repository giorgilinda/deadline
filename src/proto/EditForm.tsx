import React, { useState } from "react";
import { addDays, toISODate } from "@/lib/deadline";
import { momentFor, type Anchors, type When } from "./travel";
import { t } from "./i18n";

export interface Edited {
  text: string;
  day: number;
  time?: string;
  when?: When;
  early?: number;
}

interface Props {
  text: string;
  /** Giorni da oggi. */
  day: number;
  time?: string;
  when?: When;
  early?: number;
  /** Presenti per i promemoria di un evento. */
  anchors?: Anchors;
  onSave: (next: Edited) => void;
  /** Senza, il modulo serve ad aggiungere e si svuota dopo il salvataggio. */
  onCancel?: () => void;
}

/** Testo e momento di un promemoria: preciso, o agganciato all'evento. */
export default function EditForm({ text, day, time, when, early, anchors, onSave, onCancel }: Props) {
  const today = toISODate(new Date());
  const [chosen, setChosen] = useState<When | "">(when ?? "");
  const [minutes, setMinutes] = useState(early ?? 0);
  const anchor = chosen && anchors ? anchors[chosen] ?? anchors.event : undefined;
  // Gli eventi di tutto il giorno non hanno un orario da anticipare.
  const moment = chosen && anchors ? momentFor(anchors, chosen, minutes) : undefined;
  return (
    <form
      className="edit"
      onSubmit={(e) => {
        e.preventDefault();
        const value = (name: string) => (e.currentTarget.elements.namedItem(name) as HTMLInputElement | null)?.value.trim() ?? "";
        const name = value("text");
        const date = value("date");
        if (!name || (!anchor && !date)) return;
        onSave(
          moment && chosen
            ? { text: name, ...moment, when: chosen, early: anchor?.time && minutes ? minutes : undefined }
            : { text: name, day: Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000)), time: value("time") || undefined, when: undefined, early: undefined },
        );
        if (!onCancel) {
          e.currentTarget.reset();
          setChosen("");
          setMinutes(0);
        }
      }}
    >
      <input name="text" aria-label={t("Testo", "Text")} defaultValue={text} placeholder={t("Es. comprare i biglietti", "E.g. buy the tickets")} required />
      {anchors && (
        <select aria-label={t("Quando", "When")} value={chosen} onChange={(e) => setChosen(e.target.value as When | "")}>
          <option value="">{t("In un giorno e ora precisi", "On a specific day and time")}</option>
          <option value="event">{t("All'ora dell'evento", "At the event time")}</option>
          {anchors.leave && <option value="leave">{t("All'ora di uscita", "At departure time")} ({anchors.leave.time})</option>}
        </select>
      )}
      {anchor?.time && (
        <label className="field">
          {t("Anticipo in minuti", "Minutes in advance")}{moment?.time ? ` (${t("alle", "at")} ${moment.time})` : ""}
          <input type="number" min={0} step={5} value={minutes} onChange={(e) => setMinutes(Math.max(0, Number(e.target.value) || 0))} />
        </label>
      )}
      {!anchor && (
        <div className="row">
          <input name="date" type="date" aria-label={t("Giorno", "Day")} min={today} defaultValue={addDays(today, Math.max(0, day))} required />
          <input name="time" type="time" aria-label={t("Ora", "Time")} defaultValue={time} />
        </div>
      )}
      <div className="row">
        <button type="submit">{onCancel ? t("Salva", "Save") : t("Aggiungi", "Add")}</button>
        {onCancel && <button type="button" onClick={onCancel}>{t("Annulla", "Cancel")}</button>}
      </div>
    </form>
  );
}
