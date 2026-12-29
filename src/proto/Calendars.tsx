import React from "react";
import { readCalendars } from "@/lib/calendar";
import type { Areas } from "./data";

import { t } from "./i18n";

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
      <h3>{t("Calendari", "Calendars")}</h3>
      <p className="muted">
        {calendars.length
          ? t("Spunta i calendari da leggere. L'area vale per i loro eventi nuovi; un modello con lo stesso nome ha la precedenza.", "Tick the calendars to read. The area applies to their new events; a template with the same name takes priority.")
          : t("Per vedere qui i calendari, apri “Oggi” e premi “Aggiorna dal calendario”.", "To see your calendars here, open “Today” and press “Refresh from calendar”.")}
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
              aria-label={t(`Area di ${c.name}`, `Area for ${c.name}`)}
              disabled={!read}
              value={areas[value[c.id]] ? value[c.id] : ""}
              onChange={(e) => {
                const next = { ...value, [c.id]: e.target.value };
                if (!e.target.value) delete next[c.id];
                onChange(next);
              }}
            >
              <option value="">{t("Nessuna area", "No area")}</option>
              {Object.entries(areas).map(([id, a]) => <option key={id} value={id}>{a.name}</option>)}
            </select>
          </div>
        );
      })}
    </section>
  );
}
