import React from "react";
import type { AreaInfo, Areas as AreaMap } from "./data";

interface Props {
  areas: AreaMap;
  onChange: (id: string, info: AreaInfo) => void;
  onRemove: (id: string) => void;
}

/** Aggiungere, rinominare, colorare ed eliminare le aree. */
export default function Areas({ areas, onChange, onRemove }: Props) {
  const entries = Object.entries(areas);
  return (
    <section className="settings">
      <h3>Aree</h3>
      <ul className="areas">
        {entries.map(([id, info]) => (
          <li key={id} className="entry">
            <input type="color" aria-label={`Colore di ${info.name}`} value={info.color} onChange={(e) => onChange(id, { ...info, color: e.target.value })} />
            <input aria-label={`Nome di ${info.name}`} value={info.name} onChange={(e) => onChange(id, { ...info, name: e.target.value })} />
            <button aria-label={`Elimina ${info.name}`} disabled={entries.length === 1} onClick={() => onRemove(id)}>✕</button>
          </li>
        ))}
      </ul>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem("name") as HTMLInputElement;
          const name = input.value.trim();
          if (!name) return;
          onChange(`area-${Date.now()}`, { name, color: "#7a8699" });
          input.value = "";
        }}
      >
        <input name="name" aria-label="Nuova area" placeholder="Nuova area" />
        <button type="submit" style={{ flex: "none" }}>Aggiungi</button>
      </form>
    </section>
  );
}
