import React from "react";
import { knownArea, type Areas } from "./data";
import type { Plan } from "./plan";
import { whenLabel } from "./travel";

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
      <h3>Modelli</h3>
      <p className="muted">I modelli nascono solo quando li crei tu. Li scegli dentro un evento; con la spunta si attivano da soli sugli eventi con lo stesso nome.</p>
      {list.map(([key, plan]) => (
        <details key={key} className="template">
          <summary>{label(key)}</summary>

          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              const next = keyOf(field(e.currentTarget, "name"));
              if (!next || next === key) return;
              if (plans[next] && !window.confirm(`“${label(next)}” esiste già: sostituirlo?`)) return;
              onChange({ ...without(key), [next]: plan });
            }}
          >
            <input name="name" aria-label="Nome del modello" defaultValue={label(key)} />
            <button type="submit" style={{ flex: "none" }}>Rinomina</button>
          </form>

          <label className="field">
            Area
            <select value={knownArea(areas, plan.area)} onChange={(e) => save(key, { ...plan, area: e.target.value })}>
              {Object.entries(areas).map(([id, a]) => <option key={id} value={id}>{a.name}</option>)}
            </select>
          </label>

          <label className="field">
            Cosa porti (separate da virgole)
            <input
              defaultValue={plan.bring.join(", ")}
              onBlur={(e) => save(key, { ...plan, bring: e.target.value.split(",").map((b) => b.trim()).filter(Boolean) })}
            />
          </label>

          <strong>Da fare prima</strong>
          {plan.todos.map((todo, i) => {
            const set = (patch: Partial<Plan["todos"][number]>) =>
              save(key, { ...plan, todos: plan.todos.map((t, n) => (n === i ? { ...t, ...patch } : t)) });
            return (
              <div key={i} className="row">
                <input aria-label="Cosa fare" value={todo.text} onChange={(e) => set({ text: e.target.value })} />
                {todo.when ? (
                  <small>{whenLabel(todo.when, todo.early)}</small>
                ) : (
                  <input type="number" min={0} aria-label="Giorni prima" value={todo.before} style={{ flex: "0 0 4.5rem" }} onChange={(e) => set({ before: Math.max(0, Number(e.target.value) || 0) })} />
                )}
                <button aria-label={`Togli ${todo.text}`} style={{ flex: "none" }} onClick={() => save(key, { ...plan, todos: plan.todos.filter((_, n) => n !== i) })}>✕</button>
              </div>
            );
          })}
          <button onClick={() => save(key, { ...plan, todos: [...plan.todos, { text: "Nuovo passo", before: 1 }] })}>+ Passo (il numero è “giorni prima”)</button>

          <label className="check">
            <input type="checkbox" checked={Boolean(plan.auto)} onChange={(e) => save(key, { ...plan, auto: e.target.checked, template: true })} />
            Si attiva da solo sugli eventi con questo nome
          </label>
          <button onClick={() => window.confirm(`Eliminare il modello “${label(key)}”?`) && onChange(without(key))}>Elimina modello</button>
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
        <input name="name" aria-label="Nuovo modello" placeholder="Nuovo modello, es. Piscina" />
        <button type="submit" style={{ flex: "none" }}>Aggiungi</button>
      </form>
    </section>
  );
}
