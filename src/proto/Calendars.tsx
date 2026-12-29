import React from "react";
import { readCalendars } from "@/lib/calendar";
import type { Areas } from "./data";

interface Props {
  areas: Areas;
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
}

/** Per ogni calendario letto, l'area da dare ai suoi eventi. */
export default function Calendars({ areas, value, onChange }: Props) {
  const calendars = readCalendars();
  return (
    <section className="settings">
      <h3>Calendari</h3>
      <p className="muted">
        {calendars.length
          ? "L'area scelta vale per gli eventi nuovi di quel calendario. Un modello con lo stesso nome ha la precedenza."
          : "Per vedere qui i calendari, apri “Eventi” e premi “Aggiorna dal calendario”."}
      </p>
      {calendars.map((c) => (
        <label key={c.id} className="field">
          {c.name}
          <select
            value={areas[value[c.id]] ? value[c.id] : ""}
            onChange={(e) => {
              const next = { ...value, [c.id]: e.target.value };
              if (!e.target.value) delete next[c.id];
              onChange(next);
            }}
          >
            <option value="">Nessuna area</option>
            {Object.entries(areas).map(([id, a]) => <option key={id} value={id}>{a.name}</option>)}
          </select>
        </label>
      ))}
    </section>
  );
}
