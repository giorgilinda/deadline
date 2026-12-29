import { tidy, toEvents } from "../src/lib/calendar";
import { applyTemplate, planReminders, suggestPlan, withReadyLists } from "../src/proto/plan";

describe("eventi dal calendario", () => {
  it("legge eventi con orario e di tutto il giorno, e salta quelli annullati", () => {
    const events = toEvents([
      { id: "a", summary: "Picnic", start: { dateTime: "2027-01-08T16:00:00" } },
      { id: "b", start: { date: "2027-01-28" } },
      { id: "c", status: "cancelled", start: { date: "2027-01-02" } },
    ]);
    expect(events.map((e) => [e.title, e.date, e.time])).toEqual([
      ["Picnic", "2027-01-08", "16:00"],
      ["(senza titolo)", "2027-01-28", undefined],
    ]);
  });

  it("per un picnic propone cosa preparare la sera prima e quando uscire", () => {
    const event = { id: "a", title: "Picnic della scuola", date: "2027-01-08", time: "16:00", place: "Parco" };
    const plan = suggestPlan(event);
    expect(plan.area).toBe("bambini");
    const reminders = planReminders(event, 10, plan);
    expect(reminders.map((r) => r.day)).toEqual([7, 9, 10]);
    expect(reminders[2].time).toBe("15:30");
  });
});

describe("doppioni e ricorrenze", () => {
  it("unisce le copie e tiene solo la prossima data di una serie", () => {
    const shown = tidy([
      { id: "1", title: "Nuoto", date: "2027-01-05", time: "17:00", series: "n" },
      { id: "2", title: "nuoto ", date: "2027-01-05", time: "17:00" },
      { id: "3", title: "Nuoto", date: "2027-01-12", time: "17:00", series: "n" },
    ]);
    expect(shown.map((e) => [e.id, e.more])).toEqual([["1", 1]]);
  });
});

describe("promemoria modificati ed eventi online", () => {
  const call = { id: "c", title: "Colloquio online", date: "2027-01-08", time: "10:00", place: "Via Roma 1" };

  it("non propone il percorso per un evento online", () => {
    const plan = suggestPlan(call);
    expect(plan.online).toBe(true);
    expect(planReminders(call, 10, plan).map((r) => r.key)).not.toContain("leave");
  });

  it("applica le modifiche e le eliminazioni", () => {
    const plan = { ...suggestPlan(call), changes: { "todo:Studiare l'azienda": { text: "Leggere il sito", before: 5, time: "18:00" }, soon: { off: true } } };
    const reminders = planReminders(call, 10, plan);
    expect(reminders.find((r) => r.key === "todo:Studiare l'azienda")).toMatchObject({ text: "Leggere il sito", day: 5, time: "18:00" });
    expect(reminders.map((r) => r.key)).not.toContain("soon");
  });
});

describe("liste pronte", () => {
  it("diventano modelli senza sostituire i tuoi", () => {
    const mine = { area: "progetti", bring: [], todos: [], place: "", mode: "driving" as const, minutes: 5, margin: 0, template: true };
    const plans = withReadyLists({ colloquio: mine });
    expect(plans.colloquio).toBe(mine);
    expect(plans["festa a scuola"].todos).toHaveLength(2);
    expect(Object.keys(plans)).toHaveLength(4);
  });
});

describe("modelli", () => {
  it("copia le scelte tenendo il luogo dell'evento", () => {
    const event = { id: "x", title: "Qualcosa", date: "2027-01-08", time: "10:00", place: "Scuola" };
    const template = { ...suggestPlan({ ...event, title: "Picnic", place: "Parco" }), todos: [{ text: "Frutta", before: 2 }] };
    const plan = applyTemplate(suggestPlan(event), template);
    expect(plan.bring).toEqual(["Coperta", "Bicchieri", "Piatti"]);
    expect(plan.todos).toEqual([{ text: "Frutta", before: 2 }]);
    expect(plan.place).toBe("Scuola");
  });
});
