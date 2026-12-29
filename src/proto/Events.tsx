"use client";

import React, { useState } from "react";
import { AREAS, type Area } from "./data";
import { leaveAt, mapsUrl, type Mode } from "./travel";

export interface Reminder {
  text: string;
  day: number;
  time?: string;
  url?: string;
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

const MODES: Record<Mode, string> = {
  walking: "A piedi",
  driving: "In auto",
  transit: "Con i mezzi",
  bicycling: "In bici",
};

const TRANSPORT = {
  volo: { label: "Volo", place: "Aeroporto", mode: "transit" as Mode, minutes: 45, margin: 120 },
  treno: { label: "Treno", place: "Stazione ferroviaria", mode: "transit" as Mode, minutes: 30, margin: 20 },
  auto: { label: "Auto", place: "Granada", mode: "driving" as Mode, minutes: 240, margin: 0 },
};
type Transport = keyof typeof TRANSPORT;

const num = (value: string) => Math.max(0, Number(value) || 0);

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

  const [walk, setWalk] = useState({ place: "Parco vicino alla scuola", mode: "walking" as Mode, start: "16:00", minutes: 15, margin: 10 });
  const [trip1, setTrip] = useState({ kind: "volo" as Transport, start: "10:30", ...TRANSPORT.volo });

  const picnicLeave = leaveAt(walk.start, walk.minutes + walk.margin);
  const tripLeave = leaveAt(trip1.start, trip1.minutes + trip1.margin);
  const picnicUrl = mapsUrl(walk.place, walk.mode);
  const tripUrl = mapsUrl(trip1.place, trip1.mode);

  const items = Object.keys(bring).filter((k) => bring[k]);
  const list = items.join(", ").toLowerCase();

  const picnic: Reminder[] = items.length
    ? [
        { text: `Controllare di avere: ${list}`, day: Math.max(0, fridayDay - 3) },
        { text: `Preparare stasera: ${list}`, day: fridayDay - 1 },
      ]
    : [];
  picnic.push({
    text: `Uscire per il picnic (${MODES[walk.mode].toLowerCase()}, ${walk.minutes} min)`,
    day: fridayDay + picnicLeave.dayShift,
    time: picnicLeave.time,
    url: picnicUrl,
  });

  const trip: Reminder[] = [
    { text: "Scegliere cosa vedere a Granada", day: 0 },
    { text: `Uscire di casa per partire (${trip1.label.toLowerCase()} delle ${trip1.start})`, day: TRIP_DAY + tripLeave.dayShift, time: tripLeave.time, url: tripUrl },
    ...ACTIVITIES.filter((a) => chosen.includes(a.name)).flatMap((a): Reminder[] => {
      const url = mapsUrl(`${a.name}, Granada`, "walking");
      if (a.ticket === "online")
        return [{ text: `Comprare online i biglietti: ${a.name}`, day: Math.max(0, TRIP_DAY - a.before) }];
      if (a.ticket === "posto") return [{ text: `Fare il biglietto sul posto: ${a.name}`, day: TRIP_DAY, url }];
      return [];
    }),
    { text: "Preparare documenti, biglietti e valigie", day: TRIP_DAY - 1 },
  ];

  const timeline = (reminders: Reminder[]) => (
    <ol className="timeline">
      {[...reminders].sort((a, b) => a.day - b.day || (a.time ?? "19:00").localeCompare(b.time ?? "19:00")).map((r) => (
        <li key={r.text}>
          <small>{dayName(r.day)} · ore {r.time ?? "19:00"}</small>
          {r.text}
          {r.url && (
            <a className="maps" href={r.url} target="_blank" rel="noreferrer noopener">
              Apri in Google Maps ↗
            </a>
          )}
        </li>
      ))}
    </ol>
  );

  const confirm = (group: string, area: Area, day: number, reminders: Reminder[]) => (
    <button
      className="confirm"
      disabled={reminders.length === 0}
      onClick={() => onConfirm(group, area, day, reminders)}
    >
      {added.includes(group) ? "Aggiorna i promemoria ✓" : "Attiva questi promemoria"}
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
        <h3>Come arrivare</h3>
        <div className="fields">
          <label className="field wide">
            Dove
            <input value={walk.place} onChange={(e) => setWalk({ ...walk, place: e.target.value })} />
          </label>
          <label className="field">
            Come
            <select value={walk.mode} onChange={(e) => setWalk({ ...walk, mode: e.target.value as Mode })}>
              {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="field">
            Inizia alle
            <input type="time" value={walk.start} onChange={(e) => e.target.value && setWalk({ ...walk, start: e.target.value })} />
          </label>
          <label className="field">
            Minuti di strada
            <input type="number" min={0} value={walk.minutes} onChange={(e) => setWalk({ ...walk, minutes: num(e.target.value) })} />
          </label>
          <label className="field">
            Margine (min)
            <input type="number" min={0} value={walk.margin} onChange={(e) => setWalk({ ...walk, margin: num(e.target.value) })} />
          </label>
        </div>
        <p className="leave">
          Esci alle <b>{picnicLeave.time}</b>
          <a className="maps" href={picnicUrl} target="_blank" rel="noreferrer noopener">Controlla il percorso in Google Maps ↗</a>
        </p>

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
        <h3>Come arrivarci</h3>
        <div className="fields">
          <label className="field">
            Viaggio in
            <select value={trip1.kind} onChange={(e) => { const kind = e.target.value as Transport; setTrip({ kind, start: trip1.start, ...TRANSPORT[kind] }); }}>
              {Object.entries(TRANSPORT).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label className="field">
            Partenza alle
            <input type="time" value={trip1.start} onChange={(e) => e.target.value && setTrip({ ...trip1, start: e.target.value })} />
          </label>
          <label className="field wide">
            Da raggiungere
            <input value={trip1.place} onChange={(e) => setTrip({ ...trip1, place: e.target.value })} />
          </label>
          <label className="field">
            Minuti di strada
            <input type="number" min={0} value={trip1.minutes} onChange={(e) => setTrip({ ...trip1, minutes: num(e.target.value) })} />
          </label>
          <label className="field">
            Anticipo (min)
            <input type="number" min={0} value={trip1.margin} onChange={(e) => setTrip({ ...trip1, margin: num(e.target.value) })} />
          </label>
        </div>
        <p className="leave">
          Esci alle <b>{tripLeave.time}</b>{tripLeave.dayShift < 0 && " del giorno prima"}
          <a className="maps" href={tripUrl} target="_blank" rel="noreferrer noopener">Controlla il percorso in Google Maps ↗</a>
        </p>

        <h3>Ti ricorderò</h3>
        {timeline(trip)}
        {confirm(TRIP, "vacanze", TRIP_DAY, trip)}
      </details>
    </>
  );
}
