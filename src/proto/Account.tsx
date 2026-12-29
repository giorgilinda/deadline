import React, { useState } from "react";
import { signIn, supabase } from "@/lib/supabase";
import { disablePush, enablePush, pushSupported, testPush, VAPID_PUBLIC_KEY } from "./push";
import type { Account as User } from "./useSyncedState";

export default function Account({ account, status }: { account: User | null; status: string }) {
  const [push, setPush] = useState("");
  if (!supabase) return <p className="banner">Dati salvati solo su questo dispositivo.</p>;
  if (!account) {
    return (
      <p className="banner">
        Dati salvati solo su questo dispositivo.{" "}
        <button onClick={() => void signIn()}>Accedi con Google</button>
        {status.startsWith("Accesso") && <strong role="alert"> {status}</strong>}
      </p>
    );
  }
  const enable = () =>
    enablePush()
      .then(setPush)
      .catch((error: Error) => setPush(`Notifiche non attivate: ${error.message}`));
  return (
    <p className="banner">
      {account.email} · <span role="status">{status}</span>{" "}
      {VAPID_PUBLIC_KEY && pushSupported() && <button onClick={() => void enable()}>Attiva le notifiche</button>}{" "}
      {VAPID_PUBLIC_KEY && <button onClick={() => void testPush().then(setPush).catch(() => setPush("Prova non riuscita."))}>Invia una prova</button>}{" "}
      <button onClick={() => void disablePush().finally(() => supabase?.auth.signOut())}>Esci</button>
      {push && <span role="status"> {push}</span>}
    </p>
  );
}
