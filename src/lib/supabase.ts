import { createClient } from "@supabase/supabase-js";
import { CALENDAR_SCOPE } from "./calendar";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** `null` finché le variabili d'ambiente non sono configurate: i dati restano sul dispositivo. */
export const supabase = url && key ? createClient(url, key) : null;

/** Accesso con Google, con lettura del calendario. */
export const signIn = () =>
  supabase?.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin, scopes: CALENDAR_SCOPE },
  });
