# Configurare accesso e sincronizzazione

Senza questi passi l'app funziona e salva i dati solo sul dispositivo.

## 1. Supabase (database e accesso)

1. Su https://supabase.com crea un progetto (piano gratuito, regione in Europa).
2. **SQL Editor**: incolla il contenuto di `supabase/schema.sql` ed eseguilo.
3. **Authentication > Sign In / Providers > Google**: copia il "Callback URL" (servirà al punto 2).

## 2. Google Cloud (login)

1. Su https://console.cloud.google.com crea un progetto.
2. **Google Auth Platform**: configura l'app (utenti "External") e aggiungi il tuo indirizzo tra gli utenti di test.
3. **Clients > Create client > Web application**: in "Authorized redirect URIs" incolla il Callback URL di Supabase.
4. Copia Client ID e Client secret nella pagina del provider Google di Supabase. Il secret va solo lì.

Per leggere il calendario, nello stesso progetto Google Cloud:

- **APIs & Services > Library**: abilita **Google Calendar API**.
- **Google Auth Platform > Data Access**: aggiungi lo scope `.../auth/calendar.readonly`.

## 3. Indirizzi consentiti

In Supabase, **Authentication > URL Configuration**:

- Site URL: `https://deadline-git-prototipo-giorgilindas-projects.vercel.app`
- Redirect URLs: lo stesso indirizzo e `http://localhost:3000`

## 4. Vercel

In **Settings > Environment Variables** del progetto `deadline` aggiungi, per Preview e Production:

- `NEXT_PUBLIC_SUPABASE_URL`: l'URL del progetto Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: la chiave pubblica ("publishable" o "anon"). **Non** quella "secret" o "service_role".

Poi serve un nuovo deploy perché le variabili abbiano effetto.
