"use client";

import React from "react";
import Link from "next/link";
import { TodayList } from "@/components/TodayList";
import { useIsMounted } from "@/hooks/useIsMounted";

/** Vista compatta: titolo, link, 1–3 voci di oggi. */
export default function Widget() {
  const isMounted = useIsMounted();
  return (
    <section className="card">
      <h2>
        <Link href="/">Scadenze di oggi</Link>
      </h2>
      {isMounted ? <TodayList /> : <p className="muted">Carico…</p>}
    </section>
  );
}
