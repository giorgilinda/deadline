import React, { useState } from "react";
import { signIn, supabase } from "@/lib/supabase";
import InstallButton from "./InstallButton";
import { disablePush, enablePush, pushSupported, testPush, VAPID_PUBLIC_KEY } from "./push";
import type { Account } from "./useSyncedState";
import { t, type Lang } from "./i18n";

interface Props {
  account: Account | null;
  status: string;
  lang: Lang;
  onLang: (lang: Lang) => void;
}

export default function Settings({ account, status, lang, onLang }: Props) {
  const [push, setPush] = useState("");
  const enable = () =>
    enablePush()
      .then(setPush)
      .catch((error: Error) => setPush(`${t("Notifiche non attivate", "Notifications not enabled")}: ${error.message}`));

  return (
    <>
      <h2>{t("Impostazioni", "Settings")}</h2>

      <section className="settings">
        <h3>Lingua · Language</h3>
        <select aria-label="Lingua · Language" value={lang} onChange={(e) => onLang(e.target.value as Lang)}>
          <option value="it">Italiano</option>
          <option value="en">English</option>
        </select>
      </section>

      <section className="settings">
        <h3>Account</h3>
        {account ? (
          <>
            <p>{account.email}</p>
            <p className="muted" role="status">{status}</p>
            <button onClick={() => void disablePush().finally(() => supabase?.auth.signOut())}>{t("Esci", "Sign out")}</button>
          </>
        ) : (
          <>
            <p className="muted">{t("Dati salvati solo su questo dispositivo.", "Data saved on this device only.")}</p>
            {supabase && <button onClick={() => void signIn()}>{t("Accedi con Google", "Sign in with Google")}</button>}
            {status.startsWith(t("Accesso", "Sign-in")) && <p role="alert">{status}</p>}
          </>
        )}
      </section>

      {account && VAPID_PUBLIC_KEY && (
        <section className="settings">
          <h3>{t("Notifiche", "Notifications")}</h3>
          {pushSupported() ? (
            <>
              <p className="muted">{t("Vanno attivate su ogni dispositivo.", "Turn them on for each device.")}</p>
              <button onClick={() => void enable()}>{t("Attiva le notifiche", "Turn on notifications")}</button>
              <button onClick={() => void testPush().then(setPush).catch(() => setPush(t("Prova non riuscita.", "The test failed.")))}>{t("Invia una prova", "Send a test")}</button>
            </>
          ) : (
            <p className="muted">{t("Questo browser non le supporta. Su iPhone aggiungi prima l'app alla schermata Home.", "This browser does not support them. On iPhone, add the app to your Home Screen first.")}</p>
          )}
          <p role="status">{push}</p>
        </section>
      )}

      <InstallButton />
    </>
  );
}
