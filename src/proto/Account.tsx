import React from "react";
import { supabase } from "@/lib/supabase";
import type { Account as User } from "./useSyncedState";

export default function Account({ account, status }: { account: User | null; status: string }) {
  if (!supabase) return <p className="banner">Dati salvati solo su questo dispositivo.</p>;
  if (!account) {
    return (
      <p className="banner">
        Dati salvati solo su questo dispositivo.{" "}
        <button onClick={() => void supabase?.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } })}>
          Accedi con Google
        </button>
        {status.startsWith("Accesso") && <strong role="alert"> {status}</strong>}
      </p>
    );
  }
  return (
    <p className="banner">
      {account.email} · <span role="status">{status}</span>{" "}
      <button onClick={() => void supabase?.auth.signOut()}>Esci</button>
    </p>
  );
}
