import { tidy, toEvents } from "../src/lib/calendar";
import { planReminders, suggestPlan } from "../src/proto/plan";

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
