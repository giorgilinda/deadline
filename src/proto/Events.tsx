"use client";

import React, { useState } from "react";
import { AREAS, type Area } from "./data";

export interface Reminder {
  text: string;
  day: number;
}

interface Props {
  fridayDay: number;
  dayName: (day: number) => string;
  added: string[];
  onConfirm: (group: string, area: Area, day: number, reminders: Reminder[]) => void;
}

const PICNIC = "Picnic della scuola";
const TRIP = "Viaggio a Granada";
const TRIP_DAY = 30;

/** Attività di esempio: anticipi e modalità di acquisto vanno verificati. */
const ACTIVITIES = [
  { name: "Alhambra", ticket: "online", before: 28, note: "I posti si esauriscono: prenotare presto" },
  { name: "Spettacolo di flamenco", ticket: "online", before: 7, note: "Meglio prenotare" },
  { name: "Cappella Reale", ticket: "posto", before: 0, note: "Biglietto anche sul posto" },
  { name: "Passeggiata nell'Albaicín", ticket: "no", before: 0, note: "Gratis, senza biglietto" },
];

export default function Events({ fridayDay, dayName, added, onConfirm }: Props) {
  const [bring, setBring] = useState<Record<string, boolean>>({ Coperta: true, Bicchieri: true, Piatti: true });
  const [extra, setExtra] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);

  const items = Object.keys(bring).filter((k) => bring[k]);
  const list = items.join(", ").toLowerCase();

  const picnic: Reminder[] = items.length
    ? [
        { text: `Controllare di avere: ${list}`, day: Math.max(0, fridayDay - 3) },
        { text: `Preparare stasera: ${list}`, day: fridayDay - 1 },
      ]
    : [];

  const trip: Reminder[] = [
    { text: "Scegliere cosa vedere a Granada", day: 0 },
    ...ACTIVITIES.filter((a) => chosen.includes(a.name)).flatMap((a): Reminder[] => {
      if (a.ticket === "online")
        return [{ text: `Comprare online i biglietti: ${a.name}`, day: Math.max(0, TRIP_DAY - a.before) }];
      if (a.ticket === "posto") return [{ text: `Fare il biglietto sul posto: ${a.name}`, day: TRIP_DAY }];
      return [];
    }),
    { text: "Preparare documenti, biglietti e valigie", day: TRIP_DAY - 1 },
  ];

  const timeline = (reminders: Reminder[]) => (
    <ol className="timeline">
      {[...reminders].sort((a, b) => a.day - b.day).map((r) => (
        <li key={r.text}>
          <small>{dayName(r.day)} · ore 19:00</small>
          {r.text}
        </li>
      ))}
    </ol>
  );

  const confirm = (group: string, area: Area, day: number, reminders: Reminder[]) => (
    <button
      className="confirm"
      disabled={added.includes(group) || reminders.length === 0}
      onClick={() => onConfirm(group, area, day, reminders)}
    >
      {added.includes(group) ? "Promemoria attivati ✓" : "Attiva questi promemoria"}
    </button>
  );

  return (
    <>
      <h2>Dal tuo calendario</h2>
      <p className="muted">Eventi simulati: Google Calendar non è collegato.</p>

      <details className="event" style={{ "--area": AREAS.bambini.color } as React.CSSProperties}>
        <summary>
          {PICNIC}
          <small>{dayName(fridayDay)} · 16:00 · Parco vicino alla scuola · “Merenda insieme”</small>
        </summary>
        <h3>Cosa porti?</h3>
        <p className="muted">Esempio di proposta: la volta scorsa avevi portato queste cose.</p>
        {Object.keys(bring).map((k) => (
          <label key={k} className="check">
            <input type="checkbox" checked={bring[k]} onChange={() => setBring({ ...bring, [k]: !bring[k] })} />
            {k}
          </label>
        ))}
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            if (extra.trim()) setBring({ ...bring, [extra.trim()]: true });
            setExtra("");
          }}
        >
          <input className="grow" aria-label="Aggiungi una cosa da portare" placeholder="Aggiungi (es. tovaglioli)" value={extra} onChange={(e) => setExtra(e.target.value)} />
          <button type="submit">Aggiungi</button>
        </form>
        <h3>Ti ricorderò</h3>
        {timeline(picnic)}
        {confirm(PICNIC, "bambini", fridayDay, picnic)}
      </details>

      <details className="event" style={{ "--area": AREAS.vacanze.color } as React.CSSProperties}>
        <summary>
          {TRIP}
          <small>{dayName(TRIP_DAY)} · 3 giorni · “Con i bambini”</small>
        </summary>
        <h3>Cosa volete fare?</h3>
        <p className="muted">Proposte di esempio: tempi e biglietti vanno controllati sul sito ufficiale.</p>
        {ACTIVITIES.map((a) => (
          <label key={a.name} className="check">
            <input
              type="checkbox"
              checked={chosen.includes(a.name)}
              onChange={() =>
                setChosen(chosen.includes(a.name) ? chosen.filter((n) => n !== a.name) : [...chosen, a.name])
              }
            />
            <span>
              {a.name}
              <small>{a.note}</small>
            </span>
          </label>
        ))}
        <h3>Ti ricorderò</h3>
        {timeline(trip)}
        {confirm(TRIP, "vacanze", TRIP_DAY, trip)}
      </details>
    </>
  );
}
