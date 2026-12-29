"use client";
// PROTOTIPO DA BUTTARE: tre modi di vedere gli eventi con la loro preparazione. Dati finti, niente viene salvato.
import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "./variants.css";

type Key = "A" | "B" | "C";
const NAMES: Record<Key, string> = { A: "La giornata", B: "Il prossimo impegno", C: "In arrivo" };
const KEYS: Key[] = ["A", "B", "C"];

interface Step { when: string; text: string; today?: boolean }
interface Ev {
  id: string;
  title: string;
  color: string;
  date: string;
  inDays: string;
  place: string;
  leave?: string;
  travel?: string;
  bring: string[];
  steps: Step[];
}

const EVENTS: Ev[] = [
  { id: "dent", title: "Dentista", color: "#5b7fc4", date: "Oggi 16:00", inDays: "oggi", place: "Via Roma 12", leave: "15:20", travel: "25 min in auto", bring: ["Tessera sanitaria"], steps: [] },
  { id: "picnic", title: "Picnic della scuola", color: "#3f8f63", date: "Venerdì 12:30", inDays: "fra 3 giorni", place: "Parco del PEP", leave: "12:00", travel: "15 min a piedi", bring: ["Coperta", "Bicchieri", "Piatti"],
    steps: [{ when: "oggi", text: "Controllare di avere piatti e bicchieri", today: true }, { when: "giovedì sera", text: "Preparare la borsa" }, { when: "venerdì 12:00", text: "Uscire" }] },
  { id: "granada", title: "Viaggio a Granada", color: "#b5532b", date: "29 gennaio", inDays: "fra un mese", place: "Granada", bring: ["Documenti", "Biglietti"],
    steps: [{ when: "oggi", text: "Scegliere cosa vedere e fare", today: true }, { when: "5 gennaio", text: "Comprare i biglietti (Alhambra: online)" }, { when: "22 gennaio", text: "Controllare documenti e orari" }, { when: "28 gennaio", text: "Preparare le valigie" }] },
];

const maps = (place: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`;

interface Props { done: Set<string>; toggle: (id: string) => void }

const Tick = ({ id, text, note, done, toggle }: Props & { id: string; text: string; note?: string }) => (
  <label className={done.has(id) ? "pt-check done" : "pt-check"}>
    <input type="checkbox" checked={done.has(id)} onChange={() => toggle(id)} />
    <span>{text}{note && <small>{note}</small>}</span>
  </label>
);

const Bag = ({ ev, done, toggle }: Props & { ev: Ev }) => (
  <div className="pt-bag">
    {ev.bring.map((b) => (
      <button key={b} aria-pressed={done.has(`${ev.id}:${b}`)} onClick={() => toggle(`${ev.id}:${b}`)}>
        {done.has(`${ev.id}:${b}`) ? "✓ " : ""}{b}
      </button>
    ))}
  </div>
);

const Route = ({ ev }: { ev: Ev }) => (
  <a className="pt-route" href={maps(ev.place)} target="_blank" rel="noreferrer">
    <span>📍 {ev.place}<small>{ev.travel}</small></span><b>Percorso</b>
  </a>
);

const Head = ({ ev }: { ev: Ev }) => (
  <header style={{ borderColor: ev.color }}><b>{ev.title}</b><small>{ev.date} · {ev.inDays}</small></header>
);

/** A: la giornata come percorso orario: cosa fare prima, quando uscire, l'evento. */
function VariantA({ done, toggle }: Props) {
  const dent = EVENTS[0];
  const rows = [
    { time: "Stamattina", body: <Tick id="s1" text="Controllare di avere piatti e bicchieri" note="per il Picnic di venerdì" done={done} toggle={toggle} /> },
    { time: "Stasera", body: <Tick id="s2" text="Scegliere cosa vedere e fare" note="per Granada, fra un mese" done={done} toggle={toggle} /> },
    { time: dent.leave!, body: <div className="pt-leave"><b>🚗 Esci ora per il dentista</b><Route ev={dent} /></div> },
    { time: "16:00", body: <div className="pt-card"><Head ev={dent} /><Bag ev={dent} done={done} toggle={toggle} /></div> },
  ];
  // L'uscita va al suo orario, prima della preparazione serale.
  const ordered = [rows[0], rows[2], rows[3], rows[1]];
  return (
    <>
      <h1>Oggi</h1>
      <ol className="pt-path">{ordered.map((r) => <li key={r.time}><time>{r.time}</time><div>{r.body}</div></li>)}</ol>
    </>
  );
}

/** B: un solo evento grande: quando uscire, cosa portare, come arrivare. */
function VariantB({ done, toggle }: Props) {
  const [first, ...rest] = EVENTS;
  return (
    <>
      <section className="pt-hero">
        <small>Prossimo impegno</small>
        <h1>{first.title}</h1>
        <p className="pt-big">Esci alle {first.leave}</p>
        <p>appuntamento alle 16:00</p>
        <Route ev={first} />
        <Bag ev={first} done={done} toggle={toggle} />
      </section>
      <h2>Oggi prepara anche</h2>
      {rest.map((ev) => (
        <div key={ev.id} className="pt-card">
          <Head ev={ev} />
          {ev.steps.filter((s) => s.today).map((s) => <Tick key={s.text} id={`${ev.id}:${s.text}`} text={s.text} done={done} toggle={toggle} />)}
        </div>
      ))}
    </>
  );
}

/** C: gli eventi in arrivo, ognuno con la sua linea di preparazione. */
function VariantC({ done, toggle }: Props) {
  return (
    <>
      <h1>In arrivo</h1>
      {EVENTS.map((ev) => (
        <section key={ev.id} className="pt-card">
          <Head ev={ev} />
          {ev.steps.length > 0 && (
            <ul className="pt-track">
              {ev.steps.map((s) => (
                <li key={s.text} className={s.today ? "now" : undefined}>
                  <Tick id={`${ev.id}:${s.text}`} text={s.text} note={s.when} done={done} toggle={toggle} />
                </li>
              ))}
            </ul>
          )}
          <Bag ev={ev} done={done} toggle={toggle} />
          {ev.leave && <p className="pt-foot">Esci alle {ev.leave}</p>}
          <Route ev={ev} />
        </section>
      ))}
    </>
  );
}

export default function Variants({ variant }: { variant: Key }) {
  const router = useRouter();
  const [done, setDone] = useState(new Set<string>());
  const toggle = (id: string) => setDone((old) => {
    const next = new Set(old);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const go = useCallback(
    (step: number) => router.replace(`?variant=${KEYS[(KEYS.indexOf(variant) + step + KEYS.length) % KEYS.length]}`, { scroll: false }),
    [router, variant],
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const props = { done, toggle };
  return (
    <div className="pt">
      <p className="pt-note">Prototipo · dati finti · tutto arriva dal calendario, senza aggiungere nulla a mano</p>
      {variant === "A" && <VariantA {...props} />}
      {variant === "B" && <VariantB {...props} />}
      {variant === "C" && <VariantC {...props} />}
      <details className="pt-state"><summary>Spuntati ({done.size})</summary><pre>{[...done].join("\n")}</pre></details>
      <div className="pt-switch">
        <button onClick={() => go(-1)} aria-label="Variante precedente">←</button>
        <span>{variant} · {NAMES[variant]}</span>
        <button onClick={() => go(1)} aria-label="Variante successiva">→</button>
      </div>
    </div>
  );
}
