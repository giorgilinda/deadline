import React from "react";
import { readCalendars } from "@/lib/calendar";
import type { Areas } from "./data";

interface Props {
  areas: Areas;
  value: Record<string, string>;
  on: Record<string, boolean>;
  onChange: (value: Record<string, string>) => void;
  onToggle: (on: Record<string, boolean>) => void;
}

/** Quali calendari leggere e quale area dare ai loro eventi. */
export default function Calendars({ areas, value, on, onChange, onToggle }: Props) {
  const calendars = readCalendars();
  return (
    <section className="settings">
      <h3>Calendari</h3>
      <p className="muted">
        {calendars.length
          ? "Spunta i calendari da leggere. L'area vale per i loro eventi nuovi; un modello con lo stesso nome ha la precedenza."
          : "Per vedere qui i calendari, apri “Eventi” e premi “Aggiorna dal calendario”."}
      </p>
      {calendars.map((c) => {
        const read = on[c.id] ?? c.on ?? true;
        return (
          <div key={c.id} className="calendar">
            <label className="check">
              <input type="checkbox" checked={read} onChange={() => onToggle({ ...on, [c.id]: !read })} />
              {c.name}
            </label>
            <select
              aria-label={`Area di ${c.name}`}
              disabled={!read}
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
          </div>
        );
      })}
    </section>
  );
}
