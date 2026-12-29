-- Dispositivi iscritti alle notifiche: ognuno gestisce solo i propri.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  subscription jsonb not null,
  time_zone text not null
);
alter table public.push_subscriptions enable row level security;
create policy "solo i propri dispositivi" on public.push_subscriptions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Promemoria già inviati. Senza policy: vi accede solo il server.
create table if not exists public.sent_reminders (
  user_id uuid not null references auth.users (id) on delete cascade,
  reminder_key text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, reminder_key)
);
alter table public.sent_reminders enable row level security;

-- Ogni 5 minuti chiama l'app. Sostituisci i due segnaposto prima di eseguire.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'deadline-notify',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://INDIRIZZO-APP/api/notify',
    headers := jsonb_build_object('Authorization', 'Bearer IL-TUO-CRON-SECRET')
  );
  $$
);
