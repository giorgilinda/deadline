import React, { useEffect, useState } from "react";

import { t } from "./i18n";

/** Evento di Chrome che permette di proporre l'installazione da un pulsante nostro. */
interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
}

/** Compare solo dove il browser può installare l'app e non è già installata. */
export default function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const offer = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const done = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", done);
    // Chrome propone l'installazione solo ai siti con un service worker.
    void navigator.serviceWorker?.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  if (!prompt) return null;
  return (
    <section className="settings">
      <h3>App</h3>
      {/* La proposta si può usare una volta sola. */}
      <button onClick={() => void prompt.prompt().finally(() => setPrompt(null))}>{t("Installa l'app", "Install the app")}</button>
    </section>
  );
}
