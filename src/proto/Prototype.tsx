"use client";

import React, { useEffect, useState } from "react";
import { addDays, toISODate } from "@/lib/deadline";
import { useIsMounted } from "@/hooks/useIsMounted";
import { signIn } from "@/lib/supabase";
import Areas from "./Areas";
import { areaInfo, DEFAULT_AREAS, knownArea, type Area, type Due, type Task } from "./data";
import Settings from "./Settings";
import Templates from "./Templates";
import Calendars from "./Calendars";
import { groupLabel } from "./i18n";
import { confirmGroups, type Confirmation } from "./confirm";
import { useSyncedState } from "./useSyncedState";
import { oldTemplates, withReadyLists, type Plan, type Reminder } from "./plan";
import AddDialog from "./AddDialog";
import CalendarEvents from "./CalendarEvents";
import Today, { type TaskActions } from "./Today";
import { locale, setLang, t } from "./i18n";
import { localizeAreas, translateTasks } from "./translate";
import { localizeSamples, localizeTemplates } from "./starters";
import "./proto.css";

const TABS = ["Oggi", "Opzioni"] as const;
type Tab = (typeof TABS)[number];

const dayName = (day: number): string => {
  if (day === 0) return t("Oggi", "Today");
  if (day === 1) return t("Domani", "Tomorrow");
  const [y, m, d] = addDays(toISODate(new Date()), day).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" });
};

const ICONS: Record<Tab, string> = {
  Oggi: "M4 18h16M7 14a5 5 0 0 1 10 0M12 4v3M4.5 8l2 2M19.5 8l-2 2",
  Opzioni: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
};

const title = (text: string) => (
  <header className="title">
    <div className="date" aria-hidden="true">
      <small>{new Date().toLocaleDateString(locale(), { weekday: "short" })}</small>
      <b>{new Date().getDate()}</b>
    </div>
    <h2>{text}</h2>
  </header>
);

export default function Prototype() {
  const isMounted = useIsMounted();
  const [tab, setTab] = useState<Tab>(() => {
    // Le scorciatoie dell'icona aprono direttamente una schermata.
    const wanted = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("scheda");
    return TABS.find((name) => name === wanted) ?? "Oggi";
  });
  const { state, update, ready, account, status } = useSyncedState();
  const lang = state.lang ?? "it";
  setLang(lang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const { tasks, dues } = localizeSamples(state.tasks, state.dues, lang);
  const areas = localizeAreas(state.areas ?? DEFAULT_AREAS, lang);
  const tabName = (name: Tab) => (name === "Oggi" ? t("Oggi", "Today") : t("Opzioni", "Options"));
  const plans = state.plans ?? {};
  const setPlans = (next: Record<string, Plan>) => update({ plans: next });
  // Una volta salvato l'elenco, i modelli eliminati non tornano.
  const templates = localizeTemplates(state.templates ?? oldTemplates(state.readyLists ? plans : withReadyLists(plans)), lang);
  const setTemplates = (next: Record<string, Plan>) => update({ templates: next });
  const setTasks = (next: Task[]) => update({ tasks: next });
  const setDues = (next: Due[]) => update({ dues: next });

  if (!isMounted || !ready) return <p className="muted">{t("Carico…", "Loading…")}</p>;

  const toggle = (id: string) => setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  const hidden = state.hidden ?? [];
  const confirmEvents = (list: Confirmation[]) =>
    update({ ...confirmGroups(tasks, dues, list), hidden: hidden.filter((g) => !list.some((c) => c.group === g)) });

  const deleteTask = (task: Task) =>
    update({
      tasks: tasks.filter((t) => t.id !== task.id),
      dues: task.key ? dues.map((d) => (d.group === task.group ? { ...d, removed: [...(d.removed ?? []), task.key as string] } : d)) : dues,
    });

  const dismiss = (group: string) => {
    if (!window.confirm(t(`Togliere tutti i promemoria di “${group}”?`, `Remove all reminders for “${groupLabel(group)}”?`))) return;
    update({ dues: dues.filter((d) => d.group !== group), tasks: tasks.filter((t) => t.group !== group), hidden: [...hidden, group] });
  };

  const actions: TaskActions = {
    onToggle: toggle,
    onTomorrow: (id) => setTasks(tasks.map((t) => (t.id === id ? { ...t, day: 1, when: undefined, early: undefined, edited: true } : t))),
    onEdit: (id, next) => setTasks(tasks.map((t) => (t.id === id ? { ...t, ...next, edited: true } : t))),
    onDelete: deleteTask,
  };

  return (
    <div className="proto">
      <nav aria-label={t("Schermate", "Screens")} className="tabs">
        {TABS.map((name) => (
          <button key={name} aria-current={tab === name ? "page" : undefined} onClick={() => setTab(name)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
            <span>{tabName(name)}</span>
          </button>
        ))}
      </nav>

      {tab === "Oggi" && title(t("Oggi", "Today"))}
      <div hidden={tab !== "Oggi"} className="proto">
        {account ? (
          <CalendarEvents
            plans={plans}
            calendarAreas={state.calendarAreas ?? {}}
            calendarsOn={state.calendarsOn ?? {}}
            hidden={hidden}
            onPlan={(id, plan) => setPlans({ ...plans, [id]: plan })}
            templates={templates}
            onTemplate={(name, plan) => setTemplates({ ...templates, [name]: plan })}
            onSync={setTasks}
            dues={dues}
            onPrune={update}
            removedOf={(group) => dues.find((d) => d.group === group)?.removed ?? []}
            dayName={dayName}
            added={dues.map((d) => d.group)}
            tasks={tasks}
            actions={actions}
            onDismiss={dismiss}
            onConfirm={confirmEvents}
            areas={areas}
          />
        ) : (
          <>
            <Today items={[]} tasks={tasks} areas={areas} dayName={dayName} actions={actions} />
            <p className="muted">{t("Accedi con Google per vedere gli eventi del tuo calendario.", "Sign in with Google to see your calendar events.")}</p>
            <button onClick={() => void signIn()}>{t("Accedi con Google", "Sign in with Google")}</button>
            {status.startsWith(t("Accesso", "Sign-in")) && <p role="alert">{status}</p>}
          </>
        )}
      </div>

      <div hidden={tab !== "Opzioni"} className="proto">
        <Settings
          account={account}
          status={status}
          lang={lang}
          onLang={(next) => update({ lang: next, dues, tasks: translateTasks(tasks, plans, next) })}
        />
        <Calendars
          areas={areas}
          value={state.calendarAreas ?? {}}
          on={state.calendarsOn ?? {}}
          onChange={(calendarAreas) => update({ calendarAreas })}
          onToggle={(calendarsOn) => update({ calendarsOn })}
        />
        <Templates plans={templates} areas={areas} onChange={setTemplates} />
        <Areas
          areas={areas}
          onChange={(id, info) => update({ areas: { ...areas, [id]: info } })}
          onRemove={(id) => {
            const rest = Object.fromEntries(Object.entries(areas).filter(([key]) => key !== id));
            const target = Object.keys(rest)[0];
            if (!window.confirm(t(`Eliminare “${areas[id].name}”? Ciò che contiene passa in “${rest[target].name}”.`, `Delete “${areas[id].name}”? Its contents move to “${rest[target].name}”.`))) return;
            const moved = <T extends { area: Area }>(x: T): T => (x.area === id ? { ...x, area: target } : x);
            update({
              areas: rest,
              tasks: tasks.map(moved),
              dues: dues.map(moved),
              plans: Object.fromEntries(Object.entries(plans).map(([key, plan]) => [key, moved(plan)])),
              templates: Object.fromEntries(Object.entries(templates).map(([key, plan]) => [key, moved(plan)])),
            });
          }}
        />
      </div>

      <AddDialog
        areas={areas}
        onTask={(task) => {
          setTasks([...tasks, { ...task, id: `mia-${Date.now()}`, group: "Aggiunta da me", done: false }]);
          setTab("Oggi");
        }}
      />
    </div>
  );
}
