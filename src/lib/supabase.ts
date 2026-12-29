import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** `null` finché le variabili d'ambiente non sono configurate: i dati restano sul dispositivo. */
export const supabase = url && key ? createClient(url, key) : null;
