# Deadline

A personal assistant that turns calendar events into things to prepare. A school picnic on Friday becomes "pack the blanket, cups and plates" on Thursday evening; a trip next month becomes "choose activities" and then "buy the tickets".

It covers family life, holidays, personal projects and job search. The interface is in Italian and it is designed for Android first.

**Live app:** https://deadline-brown.vercel.app

## Features

- **Google Calendar import** (read-only): pick which calendars to read and give each one a default area. Duplicate events are removed and recurring ones show only the next date.
- **Reminders per event**: things to bring and things to do, each a chosen number of days before. All of them can be edited or deleted.
- **Templates**, created only on request: "create template from this event" saves steps, things to bring, area, place or online, and travel settings, including edited or deleted reminders. Choose one inside any event, or let it apply automatically to events with the same name.
- **Reminder timing**: a specific day and time, the time of the event, or the time to leave. The last two can be set some minutes earlier. The leave time is offered for every timed event that is not online (travel minutes plus margin). The last two follow the event when its time or travel changes, also inside templates.
- **Italian and English**: switch language in Options; the choice syncs across devices and covers the screens, dates, app-generated reminders, starter templates, sample data, notifications and AI suggestions. Text you wrote yourself is left as it is.
- **One timeline**: today's to-dos are ordered by time, and your own reminders appear among upcoming events in date order.
- **Follows the calendar**: on each refresh, departure and start alerts move with a new time, and reminders of rescheduled, renamed or deleted events are removed. Nothing is removed if a calendar could not be read completely.
- **Travel**: departure time and a Google Maps directions link; online events skip it.
- **Today** (the only main screen): what to do today, the next appointment (with leave time and route) and every upcoming event with its steps. Each event can be edited in place: things to bring, steps, travel, template, area and AI suggestion. Reminders are switched on automatically for every event; a web link as location counts as online.
- **Custom coloured areas**, and a Settings screen for calendars, templates and areas.
- **Push notifications** with the app closed (Web Push).
- **Installable PWA** with home screen shortcuts.
- **Sync across devices** after signing in with Google; without an account, data stays in the browser.
- **AI suggestions** (optional, for allow-listed accounts): Claude proposes what to prepare from the event details.

## Stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, plain CSS |
| Auth and data | Supabase (Google OAuth, Postgres with Row Level Security) |
| Scheduling | Supabase `pg_cron` calling a protected API route every 5 minutes |
| Notifications | Web Push (VAPID) and a service worker |
| AI | Claude API with structured output |
| Hosting | Vercel, deployed from GitHub |
| Quality | Jest, ESLint |

## How it works

```
Google Calendar ──(read-only, from the browser)──▶ App (PWA) ◀──sync──▶ Supabase
                                                                          │ every 5 min
                                             device ◀── Web Push ── /api/notify
```

## Privacy and security

- Calendar access is read-only. The browser calls Google directly; the access token stays on the device.
- Row Level Security limits each signed-in user to their own rows.
- Server secrets live only in environment variables, never in the repository.
- The server only sends notifications to the browsers' own push services.
- The notification endpoint requires a secret; the AI endpoint only serves allow-listed accounts.
- AI suggestions, when enabled, send the event title, description, place and date to Anthropic.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # lint and tests
npm run build
```

With no configuration the app runs with sample data stored in the browser.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sign-in and sync (public values) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Push notifications |
| `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` | Scheduled sending (secret) |
| `ANTHROPIC_API_KEY`, `AI_ALLOWED_EMAILS` | AI suggestions (optional) |

Full setup steps are in [docs/SETUP.md](docs/SETUP.md) (Italian); the database scripts are in [`supabase/`](supabase).

## Project layout

```
src/proto/     main app: screens, planning rules, sync
src/lib/       Google Calendar, Supabase, date helpers
src/app/       Next.js routes, API endpoints, PWA manifest
supabase/      database schema and scheduled job
tests/         unit tests
```

## Known limitations

- If two devices edit at the same time, the last save wins.
- No native Android widget: a web app can only offer icon shortcuts.
- Some names still come from the prototype stage (`src/proto`), and the first version's `/widget` page is still there.

## How it was built

The path from idea to the current version is in [docs/DEVELOPMENT_JOURNEY.md](docs/DEVELOPMENT_JOURNEY.md). I defined the product, tested it on my own devices and set up the services; the code was written with [Claude Code](https://claude.com/claude-code).
