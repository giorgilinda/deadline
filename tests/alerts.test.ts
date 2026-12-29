import { confirmGroups, syncAlerts } from "@/proto/confirm";
import { planReminders, suggestPlan } from "@/proto/plan";

const event = { id: "1", title: "Compleanno", date: "2027-01-02", time: "10:00", place: "Parco" };
const at = (time: string, day = 4) => ({
  group: "g",
  area: "bambini",
  day,
  reminders: planReminders({ ...event, time }, day, suggestPlan(event)),
});
const start = confirmGroups([], [], [at("10:00")]).tasks;

describe("syncAlerts", () => {
  it("sposta l'avviso di uscita se cambia l'orario, e poi si ferma", () => {
    const next = syncAlerts(start, at("15:00"))!;
    expect(next.filter((t) => t.key === "leave").map((t) => t.time)).toEqual(["14:30"]);
    expect(next.filter((t) => t.key !== "leave")).toEqual(start.filter((t) => t.key !== "leave"));
    expect(syncAlerts(next, at("15:00"))).toBeNull();
  });

  it("non tocca quelli modificati o eliminati, né riporta a oggi quelli passati", () => {
    const edited = start.map((t) => (t.key === "leave" ? { ...t, time: "08:00", edited: true } : t));
    expect(syncAlerts(edited, at("15:00"))).toBeNull();
    expect(syncAlerts(start.filter((t) => t.key !== "leave"), at("15:00"), ["leave"])).toBeNull();
    const past = start.map((t) => (t.key === "leave" ? { ...t, day: -1 } : t));
    expect(syncAlerts(past, at("10:00", 0))).toBeNull();
  });
});
