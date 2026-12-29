"use client";

import React, { useState } from "react";
import {
  TEMPLATES,
  draftSteps,
  toISODate,
  type Deadline,
} from "@/lib/deadline";

const newId = () => crypto.randomUUID();

/** Scadenza + template → bozza da correggere → salva. */
export const DeadlineEditor: React.FC<{
  initial?: Deadline;
  onSave: (deadline: Deadline) => void;
  onCancel?: () => void;
}> = ({ initial, onSave, onCancel }) => {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [draft, setDraft] = useState<Deadline | null>(initial ?? null);

  const propose = (event: React.FormEvent) => {
    event.preventDefault();
    const template = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];
    if (!title.trim() || !due) return;
    setDraft({
      id: newId(),
      title: title.trim(),
      due,
      steps: draftSteps(template, due, toISODate(new Date()), newId),
    });
  };

  if (!draft) {
    return (
      <form onSubmit={propose} className="stack">
        <label className="field">
          Cosa scade
          <input required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          Entro il
          <input
            required
            type="date"
            min={toISODate(new Date())}
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </label>
        <label className="field">
          Template
          <select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
            {TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="primary">
          Proponi i passi
        </button>
      </form>
    );
  }

  const editStep = (id: string, change: { text?: string; date?: string }) =>
    setDraft({
      ...draft,
      steps: draft.steps.map((s) => (s.id === id ? { ...s, ...change } : s)),
    });

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    onSave({
      ...draft,
      steps: [...draft.steps].sort((a, b) => a.date.localeCompare(b.date)),
    });
    setDraft(null);
    setTitle("");
    setDue("");
  };

  return (
    <form onSubmit={save} className="stack">
      <p>
        <strong>{draft.title}</strong>: correggi i passi, poi salva.
      </p>
      {draft.steps.map((step, i) => (
        <div key={step.id} className="row wrap">
          <input
            required
            className="grow"
            aria-label={`Passo ${i + 1}`}
            value={step.text}
            onChange={(e) => editStep(step.id, { text: e.target.value })}
          />
          <input
            required
            type="date"
            aria-label={`Data del passo ${i + 1}`}
            value={step.date}
            onChange={(e) => editStep(step.id, { date: e.target.value })}
          />
          <button
            type="button"
            aria-label={`Togli il passo ${i + 1}`}
            onClick={() =>
              setDraft({ ...draft, steps: draft.steps.filter((s) => s.id !== step.id) })
            }
          >
            ✕
          </button>
        </div>
      ))}
      <div className="row wrap">
        <button
          type="button"
          onClick={() =>
            setDraft({
              ...draft,
              steps: [...draft.steps, { id: newId(), text: "", date: draft.due, done: false }],
            })
          }
        >
          + Passo
        </button>
        <button type="submit" className="primary">
          Salva
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft(null);
            onCancel?.();
          }}
        >
          Annulla
        </button>
      </div>
    </form>
  );
};
