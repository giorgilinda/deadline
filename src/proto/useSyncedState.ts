import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { forgetCalendar, rememberToken } from "@/lib/calendar";
import { toISODate } from "@/lib/deadline";
import { supabase } from "@/lib/supabase";
import { t } from "./i18n";
import { rebase, sampleState, withoutSamples, type AppState } from "./state";

const KEY = "deadline-proto";

const readLocal = (): AppState => {
  const today = toISODate(new Date());
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return rebase(JSON.parse(saved) as AppState, today);
  } catch {
    // Dati illeggibili o archivio bloccato: si riparte dagli esempi.
  }
  return sampleState(today);
};

const writeLocal = (state: AppState) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Archivio pieno o bloccato: i dati restano in memoria.
  }
};

export interface Account {
  email: string;
}

/**
 * Stato dell'app salvato sul dispositivo e, dopo l'accesso, nell'account.
 * Se due dispositivi modificano insieme, vale l'ultimo salvataggio.
 */
export function useSyncedState() {
  const [state, setState] = useState<AppState>(() => sampleState(toISODate(new Date())));
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Si scrive nell'account solo dopo averlo letto, per non sovrascriverlo.
  const loadedFor = useRef<string | null>(null);

  const save = useCallback(async (userId: string, data: AppState) => {
    if (!supabase) return;
    const { error } = await supabase.from("app_state").upsert({ user_id: userId, data, updated_at: new Date().toISOString() });
    setStatus(error ? t("Non sincronizzato: riproverò alla prossima modifica.", "Not synced: I will retry at your next change.") : t("Sincronizzato", "Synced"));
  }, []);

  const pull = useCallback(async (userId: string) => {
    if (!supabase || timer.current) return;
    const { data, error } = await supabase.from("app_state").select("data").eq("user_id", userId).maybeSingle();
    if (error) {
      setStatus(t("Non riesco a leggere i dati dell'account.", "I can't read your account data."));
      return;
    }
    const next = data ? rebase(data.data as AppState, toISODate(new Date())) : withoutSamples(readLocal());
    loadedFor.current = userId;
    setState(next);
    writeLocal(next);
    if (data) setStatus(t("Sincronizzato", "Synced"));
    else await save(userId, next);
  }, [save]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lettura dell'archivio del browser dopo il montaggio
    setState(readLocal());
    if (!supabase) {
      setReady(true);
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.provider_token) rememberToken(session.provider_token);
      setUser(session?.user ?? null);
      if (event === "SIGNED_OUT") {
        // I dati dell'account non restano visibili dopo l'uscita.
        loadedFor.current = null;
        localStorage.removeItem(KEY);
        forgetCalendar();
        setState(sampleState(toISODate(new Date())));
      }
      setReady(true);
    });
    // Se il ritorno da Google fallisce, il motivo va mostrato invece di restare in silenzio.
    void supabase.auth.initialize().then(({ error }) => {
      if (error) setStatus(`${t("Accesso non riuscito", "Sign-in failed")}: ${error.message}`);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lo stato cambia dopo la risposta del database
    void pull(userId);
    const onFocus = () => void pull(userId);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [userId, pull]);

  const update = useCallback((patch: Partial<AppState>) => {
    setState((current) => {
      const next = { ...current, ...patch };
      writeLocal(next);
      if (userId && loadedFor.current === userId) {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          timer.current = null;
          void save(userId, next);
        }, 600);
      }
      return next;
    });
  }, [userId, save]);

  const account: Account | null = user ? { email: user.email ?? "" } : null;
  return { state, update, ready, account, status };
}
