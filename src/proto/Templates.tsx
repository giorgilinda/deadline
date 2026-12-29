import React from "react";
import { knownArea, type Areas } from "./data";
import type { Plan } from "./plan";
import { whenLabel } from "./travel";

import { t } from "./i18n";

interface Props {
  plans: Record<string, Plan>;
  areas: Areas;
  onChange: (plans: Record<string, Plan>) => void;
}

const keyOf = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");
const label = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);
const field = (form: HTMLFormElement, name: string) => (form.elements.namedItem(name) as HTMLInputElement).value.trim();

/** Creare, cambiare ed eliminare i modelli degli eventi. */
export default function Templates({ plans, areas, onChange }: Props) {
  const list = Object.entries(plans).filter(([, p]) => p.template || p.auto);
  const save = (key: string, plan: Plan) => onChange({ ...plans, [key]: plan });
  const without = (key: string) => Object.fromEntries(Object.entries(plans).filter(([k]) => k !== key));

  return (
    <section className="settings">
      <h3>{t("Modelli", "Templates")}</h3>
      <p className="muted">{t("I modelli nascono solo quando li crei tu. Li scegli dentro un evento; con la spunta si attivano da soli sugli eventi con lo stesso nome.", "Templates exist only when you create them. Pick one inside an event; when ticked, it applies by itself to events with the same name.")}</p>
      {list.map(([key, plan]) => (
        <details key={key} className="template">
          <summary>{label(key)}</summary>

          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              const next = keyOf(field(e.currentTarget, "name"));
              if (!next || next === key) return;
              if (plans[next] && !window.confirm(t(`“${label(next)}” esiste già: sostituirlo?`, `“${label(next)}” already exists: replace it?`))) return;
              onChange({ ...without(key), [next]: plan });
            }}
          >
            <input name="name" aria-label={t("Nome del modello", "Template name")} defaultValue={label(key)} />
            <button type="submit" style={{ flex: "none" }}>{t("Rinomina", "Rename")}</button>
          </form>

          <label className="field">
            Area
            <select value={knownArea(areas, plan.area)} onChange={(e) => save(key, { ...plan, area: e.target.value })}>
              {Object.entries(areas).map(([id, a]) => <option key={id} value={id}>{a.name}</option>)}
            </select>
          </label>

          <label className="field">
            {t("Cosa porti (separate da virgole)", "What to bring (comma separated)")}
            <input
              defaultValue={plan.bring.join(", ")}
              onBlur={(e) => save(key, { ...plan, bring: e.target.value.split(",").map((b) => b.trim()).filter(Boolean) })}
            />
          </label>

          <strong>{t("Da fare prima", "To do beforehand")}</strong>
          {plan.todos.map((todo, i) => {
            const set = (patch: Partial<Plan["todos"][number]>) =>
              save(key, { ...plan, todos: plan.todos.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
            return (
              <div key={i} className="row">
                <input aria-label={t("Cosa fare", "What to do")} value={todo.text} onChange={(e) => set({ text: e.target.value })} />
                {todo.when ? (
                  <small>{whenLabel(todo.when, todo.early)}</small>
                ) : (
                  <input type="number" min={0} aria-label={t("Giorni prima", "Days before")} value={todo.before} style={{ flex: "0 0 4.5rem" }} onChange={(e) => set({ before: Math.max(0, Number(e.target.value) || 0) })} />
                )}
                <button aria-label={`${t("Togli", "Remove")} ${todo.text}`} style={{ flex: "none" }} onClick={() => save(key, { ...plan, todos: plan.todos.filter((_, n) => n !== i) })}>✕</button>
              </div>
            );
          })}
          <button onClick={() => save(key, { ...plan, todos: [...plan.todos, { text: t("Nuovo passo", "New step"), before: 1 }] })}>{t("+ Passo (il numero è “giorni prima”)", "+ Step (the number is “days before”)")}</button>

          <label className="check">
            <input type="checkbox" checked={Boolean(plan.auto)} onChange={(e) => save(key, { ...plan, auto: e.target.checked, template: true })} />
            {t("Si attiva da solo sugli eventi con questo nome", "Applies by itself to events with this name")}
          </label>
          <button onClick={() => window.confirm(t(`Eliminare il modello “${label(key)}”?`, `Delete template “${label(key)}”?`)) && onChange(without(key))}>{t("Elimina modello", "Delete template")}</button>
        </details>
      ))}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const key = keyOf(field(form, "name"));
          if (!key) return;
          save(key, {
            ...(plans[key] ?? { area: Object.keys(areas)[0], bring: [], todos: [], place: "", mode: "driving", minutes: 20, margin: 10 }),
            template: true,
          });
          form.reset();
        }}
      >
        <input name="name" aria-label={t("Nuovo modello", "New template")} placeholder={t("Nuovo modello, es. Piscina", "New template, e.g. Swimming")} />
        <button type="submit" style={{ flex: "none" }}>{t("Aggiungi", "Add")}</button>
      </form>
    </section>
  );
}
