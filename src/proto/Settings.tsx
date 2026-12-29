import React, { useState } from "react";
import { signIn, supabase } from "@/lib/supabase";
import InstallButton from "./InstallButton";
import { disablePush, enablePush, pushSupported, testPush, VAPID_PUBLIC_KEY } from "./push";
import type { Account } from "./useSyncedState";

export default function Settings({ account, status }: { account: Account | null; status: string }) {
  const [push, setPush] = useState("");
  const enable = () =>
    enablePush()
      .then(setPush)
      .catch((error: Error) => setPush(`Notifiche non attivate: ${error.message}`));

  return (
    <>
      <h2>Impostazioni</h2>

      <section className="settings">
        <h3>Account</h3>
        {account ? (
          <>
            <p>{account.email}</p>
            <p className="muted" role="status">{status}</p>
            <button onClick={() => void disablePush().finally(() => supabase?.auth.signOut())}>Esci</button>
          </>
        ) : (
          <>
            <p className="muted">Dati salvati solo su questo dispositivo.</p>
            {supabase && <button onClick={() => void signIn()}>Accedi con Google</button>}
            {status.startsWith("Accesso") && <p role="alert">{status}</p>}
          </>
        )}
      </section>

      {account && VAPID_PUBLIC_KEY && (
        <section className="settings">
          <h3>Notifiche</h3>
          {pushSupported() ? (
            <>
              <p className="muted">Vanno attivate su ogni dispositivo.</p>
              <button onClick={() => void enable()}>Attiva le notifiche</button>
              <button onClick={() => void testPush().then(setPush).catch(() => setPush("Prova non riuscita."))}>Invia una prova</button>
            </>
          ) : (
            <p className="muted">Questo browser non le supporta. Su iPhone aggiungi prima l&apos;app alla schermata Home.</p>
          )}
          <p role="status">{push}</p>
        </section>
      )}

      <InstallButton />
    </>
  );
}
