"use client";

import React, { useState } from "react";
import { useDeadlineStore } from "@/store/useDeadlineStore";

/** Board con i link alle proprie app. Accetta solo indirizzi http(s). */
export const Board: React.FC = () => {
  const { links, addLink, removeLink } = useDeadlineStore();
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^https?:\/\//i.test(url)) return;
    addLink({ id: crypto.randomUUID(), label: label.trim() || url, url });
    setLabel("");
    setUrl("");
  };

  return (
    <>
      <ul className="list">
        {links.map((link) => (
          <li key={link.id} className="row">
            <a className="grow" href={link.url} target="_blank" rel="noreferrer noopener">
              {link.label}
            </a>
            <button aria-label={`Togli ${link.label}`} onClick={() => removeLink(link.id)}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="row wrap">
        <input aria-label="Nome del link" placeholder="Nome" value={label} onChange={(e) => setLabel(e.target.value)} />
        <input
          required
          type="url"
          pattern="https?://.*"
          className="grow"
          aria-label="Indirizzo del link"
          placeholder="https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button type="submit">Aggiungi</button>
      </form>
    </>
  );
};
