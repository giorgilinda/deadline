# From idea to the current version

## The problem

I kept forgetting the small things around events: plates and cups for a school party, booking holiday activities in time. A calendar says *when* something happens, not *what to do before it*. I used [Daycalia](https://daycalia.com/) as a reference and wanted something similar for family life, holidays, projects and job search.

## How I worked

I acted as product owner and tester; Claude Code wrote the code. Each iteration followed the same loop: describe the need, look at the result, give feedback, publish. Changes were checked with lint, tests and a production build, and deployed by Vercel from GitHub.

## Steps

| # | Step | What changed | What drove it |
|---|---|---|---|
| 1 | First version | Deadlines split into steps from a template, `.ics` export | Starting idea |
| 2 | Clickable prototype | Screens with sample data, no database | It looked like a plain task list; I wanted to see screens before adding a backend |
| 3 | Event-driven reminders | Simulated calendar events (a picnic, a trip) that produce reminders | Two concrete examples of what I needed |
| 4 | Travel and design | Departure time, Google Maps link, new layout and colours | Screenshots of the reference app; I disliked its pink background |
| 5 | Accounts and sync | Supabase with Google sign-in | Use it on several devices |
| 6 | Real calendar | Read-only Google Calendar import | Replace the simulated events |
| 7 | Notifications | Web Push sent on a schedule | Reminders with the app closed |
| 8 | Less noise | Duplicate removal, reusable plans, AI suggestions | Many repeated events |
| 9 | Android | Installable app, high-priority push, test button | Notifications reached the desktop but not the phone |
| 10 | Settings and simplification | Settings screen; separate job tab removed | Job search works like any other area |
| 11 | Control | Editable reminders, custom areas, online events, lighter UI | Suggestions must be a starting point, not a fixed list |
| 12 | Templates | Create, edit and delete; merged with the ready-made lists | The two concepts were confusing |
| 13 | Calendars and deadlines | Choose calendars and default areas; compact timeline; edit and delete deadlines | Daily use with real calendars |
| 14 | "Today" first | Main screen shows the next appointment (leave time, route, things to bring), today’s preparation and the steps of each event; reminders switch on automatically; a single "Add" form | Reminders still had to be activated by hand, only "Today" was useful, and "task vs deadline" was unclear |
| 15 | One screen | Events are edited inside "Today"; Events, Week and Deadlines tabs removed; link locations treated as online; the next appointment states how many days away it is | On real data I could not fix a wrong route or gift from the new screen, the AI button was gone, and an event days away looked like today’s |
| 16 | Templates on request | A template is created only with "create from this event" and keeps everything shown on it; using a template no longer creates another one | Templates piled up on their own, and did not contain all the changes made to an event |
| 17 | Reminder timing | Each event reminder can use a specific day and time, the event time, or the leave time | "Days before" could not express "when the event starts" or "when I have to leave" |
| 18 | Leave time without a place | "At leave time" is offered for any timed, in-person event | The option was missing for events with no location in the calendar |
| 19 | Advance notice | Reminders tied to the event or to leaving can fire some minutes before | Being reminded exactly when leaving is too late to get ready |

## Problems solved along the way

| Symptom | Cause and fix |
|---|---|
| "Failed to fetch" at sign-in | The Content Security Policy blocked Supabase; the policy now allows it |
| Notifications on desktop only | The phone was using the site in a browser tab; installing the PWA fixed it |
| The same event shown several times | Copies across calendars and recurring series are now merged |
| Some calendars missing | Only calendars ticked in Google were read; the app now lists all of them |
| Departure notifications kept the old time after an event was rescheduled | Reminders were written once, when first switched on; time-based alerts are now realigned on every calendar refresh, leaving hand-edited ones alone |
| Reminders for events that had been moved or cancelled still fired | Groups with no matching event are removed after a fresh, complete calendar read; a partial read or the offline copy never deletes anything |
| Hand-added reminders for future days were easy to miss at the bottom | They now sit in "In arrivo" with the events, sorted by date; today's list is sorted by time |
| Interface available in Italian only | Added English with a small two-string helper (no i18n library); already stored automatic reminders are rewritten when the language changes, keeping ticks and leaving user text alone |
| Starter templates and sample data stayed in Italian | They follow the language too, as long as they have not been customised |

## What I learned

- Concrete examples ("picnic on Friday, what should I bring?") led to better results than feature lists.
- A prototype with sample data exposed a wrong direction before any backend work.
- Testing on the real phone found problems that automated tests could not.
- A new main screen is only finished when it can also edit; showing was not enough.
- Saving something the user did not ask to save creates clutter, however helpful it was meant to be.
- Features that overlap confuse users; merging them was better than explaining them.
- A prototype must keep the core idea: the first variants of the new main screen looked like a to-do list, and only the event-centred ones answered the question.

## Next steps

- Evaluate the AI suggestions (now configured on the live app) with real events.
- Rename the prototype folders and remove the leftover first-version code.
- Handle simultaneous edits from two devices better than "last save wins".
