"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Board } from "@/components/Board";
import { DeadlineEditor } from "@/components/DeadlineEditor";
import { TodayList } from "@/components/TodayList";
import { useIsMounted } from "@/hooks/useIsMounted";
import { formatDate, type Deadline } from "@/lib/deadline";
import { toICS } from "@/lib/ics";
import { useDeadlineStore } from "@/store/useDeadlineStore";

const downloadICS = (deadline: Deadline) => {
  const url = URL.createObjectURL(
    new Blob([toICS(deadline)], { type: "text/calendar;charset=utf-8" })
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `${deadline.title.replace(/[^\p{L}\p{N}]+/gu, "-") || "scadenza"}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default function Home() {
  const isMounted = useIsMounted();
  const { deadlines, saveDeadline, removeDeadline, toggleStep } = useDeadlineStore();
  const [editing, setEditing] = useState<string | null>(null);

  if (!isMounted) return <p className="muted">Carico…</p>;

  return (
    <>
      <section className="card">
        <h2>Oggi</h2>
        <TodayList />
        <p>
          <Link href="/widget">Apri il widget</Link>
        </p>
      </section>

      <section className="card">
        <h2>Nuova scadenza</h2>
        <DeadlineEditor onSave={saveDeadline} />
      </section>

      <section className="card">
        <h2>Scadenze</h2>
        {deadlines.length === 0 && <p className="muted">Nessuna scadenza.</p>}
        {deadlines.map((d) =>
          editing === d.id ? (
            <DeadlineEditor
              key={d.id}
              initial={d}
              onSave={(next) => {
                saveDeadline(next);
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <article key={d.id} className="deadline">
              <h3>
                {d.title} <span className="muted">· {formatDate(d.due)}</span>
              </h3>
              <ul className="list">
                {d.steps.map((step) => (
                  <li key={step.id}>
                    <label className="row">
                      <input
                        type="checkbox"
                        checked={step.done}
                        onChange={() => toggleStep(d.id, step.id)}
                      />
                      <span className={step.done ? "grow done" : "grow"}>{step.text}</span>
                      <span className="muted">{formatDate(step.date)}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="row wrap">
                <button className="primary" onClick={() => downloadICS(d)}>
                  Esporta .ics
                </button>
                <button onClick={() => setEditing(d.id)}>Modifica</button>
                <button
                  onClick={() => {
                    if (window.confirm(`Eliminare "${d.title}"?`)) removeDeadline(d.id);
                  }}
                >
                  Elimina
                </button>
              </div>
            </article>
          )
        )}
      </section>

      <section className="card">
        <h2>Le mie app</h2>
        <Board />
      </section>
    </>
  );
}
