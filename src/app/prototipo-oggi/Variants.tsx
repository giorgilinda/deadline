"use client";
// PROTOTIPO DA BUTTARE
import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "./variants.css";

type Key = "A" | "B" | "C";
const NAMES: Record<Key, string> = { A: "Agenda", B: "Una cosa alla volta", C: "Per evento" };

interface Item {
  id: string;
  text: string;
  /** 0 = oggi, 1 = domani. */
  day: number;
  time?: string;
  /** L'evento per cui serve. */
  why?: string;
  auto?: boolean;
  done?: boolean;
}

const SAMPLE: Item[] = [
  { id: "1", text: "Comprare piatti e bicchieri", day: 0, time: "17:00", why: "Festa a scuola · venerdì", auto: true },
  { id: "2", text: "Uscire per il dentista", day: 0, time: "15:20", why: "Dentista · 16:00", auto: true },
  { id: "3", text: "Comprare il regalo", day: 0, why: "Compleanno · sabato", auto: true },
  { id: "4", text: "Chiamare l'idraulico", day: 0, time: "11:00" },
  { id: "5", text: "Preparare la borsa piscina", day: 1, why: "Nuoto · domani 16:30", auto: true },
  { id: "6", text: "Studiare l'azienda", day: 1, why: "Colloquio · giovedì", auto: true },
];
const EVENTS = [
  { time: "09:00", text: "Riunione genitori" },
  { time: "16:00", text: "Dentista" },
];

interface Props {
  items: Item[];
  toggle: (id: string) => void;
  drop: (id: string) => void;
  later: (id: string) => void;
  add: (item: Omit<Item, "id">) => void;
}

const byTime = (a: { time?: string }, b: { time?: string }) => (a.time ?? "99").localeCompare(b.time ?? "99");
const WHEN = ["Oggi", "Domani", "Fra una settimana"];

/** Un solo modo di aggiungere: cosa e quando. */
function AddSheet({ add, label }: { add: Props["add"]; label: string }) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(0);
  return (
    <>
      <button className="pt-fab" onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <form
          className="pt-sheet"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            add({ text: String(f.get("text")), day, time: String(f.get("time")) || undefined });
            setOpen(false);
          }}
        >
          <input name="text" placeholder="Cosa ti devo ricordare?" required autoFocus />
          <div className="pt-row">
            {WHEN.map((w, i) => (
              <button type="button" key={w} aria-pressed={day === (i === 2 ? 7 : i)} onClick={() => setDay(i === 2 ? 7 : i)}>{w}</button>
            ))}
          </div>
          <input name="time" type="time" aria-label="Ora (facoltativa)" />
          <div className="pt-row">
            <button type="submit">Ricordamelo</button>
            <button type="button" onClick={() => setOpen(false)}>Annulla</button>
          </div>
        </form>
      )}
    </>
  );
}

const Check = ({ item, toggle }: { item: Item; toggle: Props["toggle"] }) => (
  <label className={item.done ? "pt-check done" : "pt-check"}>
    <input type="checkbox" checked={!!item.done} onChange={() => toggle(item.id)} />
    <span>{item.text}{item.why && <small>{item.auto ? "✨ " : ""}{item.why}</small>}</span>
  </label>
);

/** A: tutta la giornata in un'unica lista, per ora. */
function VariantA({ items, toggle, drop, add }: Props) {
  const rows = [
    ...EVENTS.map((e) => ({ ...e, event: true as const, item: undefined })),
    ...items.filter((i) => i.day === 0).map((i) => ({ time: i.time, text: i.text, event: false as const, item: i })),
  ].sort(byTime);
  const tomorrow = items.filter((i) => i.day === 1);
  return (
    <>
      <h1>Oggi</h1>
      <ul className="pt-agenda">
        {rows.map((r) => (
          <li key={r.item?.id ?? r.text} className={r.event ? "event" : undefined}>
            <time>{r.time ?? "—"}</time>
            {r.item ? <Check item={r.item} toggle={toggle} /> : <b>{r.text}</b>}
            {r.item && <button className="pt-x" aria-label={`Non serve: ${r.text}`} onClick={() => drop(r.item.id)}>✕</button>}
          </li>
        ))}
      </ul>
      {tomorrow.length > 0 && (
        <details className="pt-more">
          <summary>Stasera, per domani ({tomorrow.length})</summary>
          {tomorrow.map((i) => <Check key={i.id} item={i} toggle={toggle} />)}
        </details>
      )}
      <AddSheet add={add} label="+ Ricordami" />
    </>
  );
}

/** B: una cosa grande da fare adesso, il resto in coda. */
function VariantB({ items, toggle, drop, later, add }: Props) {
  const open = items.filter((i) => i.day === 0 && !i.done).sort(byTime);
  const [next, ...rest] = open;
  const done = items.filter((i) => i.day === 0 && i.done).length;
  return (
    <>
      <p className="pt-count">{open.length ? `${open.length} da fare · ${done} fatte` : "Finito per oggi"}</p>
      {next ? (
        <section className="pt-focus">
          <small>{next.time ? `Alle ${next.time}` : "Oggi"}</small>
          <h1>{next.text}</h1>
          {next.why && <p>{next.why}</p>}
          <button className="primary" onClick={() => toggle(next.id)}>Fatto</button>
          <div className="pt-row">
            <button onClick={() => later(next.id)}>Domani</button>
            <button onClick={() => drop(next.id)}>Non serve</button>
          </div>
        </section>
      ) : (
        <section className="pt-focus"><h1>Niente altro 🎉</h1></section>
      )}
      {rest.length > 0 && (
        <ul className="pt-queue">{rest.map((i) => <li key={i.id}><span>{i.text}</span><time>{i.time}</time></li>)}</ul>
      )}
      <p className="pt-foot">Domani: {items.filter((i) => i.day === 1).map((i) => i.text).join(" · ") || "niente"}</p>
      <AddSheet add={add} label="+" />
    </>
  );
}

/** C: in alto si scrive e basta; sotto, le cose raggruppate per l'evento a cui servono. */
function VariantC({ items, toggle, drop, add }: Props) {
  const [text, setText] = useState("");
  const groups = new Map<string, Item[]>();
  items.filter((i) => i.day <= 1).forEach((i) => {
    const key = i.why ?? "Altre cose";
    groups.set(key, [...(groups.get(key) ?? []), i]);
  });
  return (
    <>
      <form
        className="pt-quick"
        onSubmit={(e) => {
          e.preventDefault();
          // "domani 17 comprare il latte" → giorno, ora, testo.
          let rest = text.trim();
          const day = /^domani\b/i.test(rest) ? 1 : 0;
          rest = rest.replace(/^(oggi|domani)\s*/i, "");
          const time = /^(\d{1,2})(?::(\d{2}))?\s+/.exec(rest);
          if (time) rest = rest.slice(time[0].length);
          if (!rest) return;
          add({ text: rest, day, time: time ? `${time[1].padStart(2, "0")}:${time[2] ?? "00"}` : undefined });
          setText("");
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="domani 17 comprare il latte" aria-label="Aggiungi" />
        <button type="submit">Aggiungi</button>
      </form>
      {[...groups].map(([name, list]) => (
        <section key={name} className="pt-group">
          <header>
            <b>{name}</b>
            {list.some((i) => i.auto) && <button onClick={() => list.forEach((i) => drop(i.id))}>Non mi serve</button>}
          </header>
          {list.map((i) => (
            <div key={i.id} className="pt-line">
              <Check item={i} toggle={toggle} />
              <em>{i.day === 0 ? i.time ?? "oggi" : "domani"}</em>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

const KEYS: Key[] = ["A", "B", "C"];

export default function Variants({ variant }: { variant: Key }) {
  const router = useRouter();
  const [items, setItems] = useState(SAMPLE);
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

  const patch = (id: string, next: Partial<Item>) => setItems((all) => all.map((i) => (i.id === id ? { ...i, ...next } : i)));
  const props: Props = {
    items,
    toggle: (id) => setItems((all) => all.map((i) => (i.id === id ? { ...i, done: !i.done } : i))),
    drop: (id) => setItems((all) => all.filter((i) => i.id !== id)),
    later: (id) => patch(id, { day: 1 }),
    add: (item) => setItems((all) => [...all, { ...item, id: `n${all.length}-${item.text}` }]),
  };

  return (
    <div className="pt">
      <p className="pt-note">Prototipo · dati finti · ✨ = aggiunto da solo dal calendario</p>
      {variant === "A" && <VariantA {...props} />}
      {variant === "B" && <VariantB {...props} />}
      {variant === "C" && <VariantC {...props} />}
      <details className="pt-state"><summary>Stato ({items.length})</summary><pre>{JSON.stringify(items, null, 1)}</pre></details>
      <div className="pt-switch">
        <button onClick={() => go(-1)} aria-label="Variante precedente">←</button>
        <span>{variant} · {NAMES[variant]}</span>
        <button onClick={() => go(1)} aria-label="Variante successiva">→</button>
      </div>
    </div>
  );
}
