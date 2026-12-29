import { confirmGroups } from "@/proto/confirm";
import { anchorsOf, planReminders, suggestPlan } from "@/proto/plan";

const event = { id: "1", title: "Compleanno", date: "2027-01-02", time: "10:00", place: "Parco" };
const plan = { ...suggestPlan(event), bring: [], todos: [
  { text: "Auguri", before: 0, when: "event" as const },
  { text: "Prendi il regalo", before: 0, when: "leave" as const },
] };

describe("promemoria agganciati all'evento", () => {
  it("seguono l'ora dell'evento e di uscita", () => {
    const list = planReminders(event, 4, plan);
    expect(list.find((r) => r.text === "Auguri")).toMatchObject({ day: 4, time: "10:00" });
    expect(list.find((r) => r.text === "Prendi il regalo")).toMatchObject({ day: 4, time: "09:30" });
  });

  it("si spostano anche se il testo è stato modificato", () => {
    const tasks = [{ id: "g-x", key: "todo:Auguri", group: "g", area: "bambini", text: "Auguri a Julian", day: 4, time: "10:00", when: "event" as const, done: false, edited: true }];
    const later = { ...event, time: "15:00" };
    const next = confirmGroups(tasks, [], [{ group: "g", area: "bambini", day: 4, reminders: planReminders(later, 4, plan), anchors: anchorsOf(later, 4, plan) }]);
    expect(next.tasks.find((t) => t.text === "Auguri a Julian")?.time).toBe("15:00");
  });

  it("senza ora di uscita vale l'ora dell'evento", () => {
    const list = planReminders(event, 4, { ...plan, online: true });
    expect(list.find((r) => r.text === "Prendi il regalo")).toMatchObject({ time: "10:00" });
  });
});

describe("ora di uscita senza luogo", () => {
  it("si calcola dai minuti di strada e dal margine, ma non crea l'avviso di uscita", () => {
    const noPlace = { ...event, place: "" };
    const list = planReminders(noPlace, 4, { ...plan, place: "" });
    expect(list.find((r) => r.text === "Prendi il regalo")).toMatchObject({ time: "09:30" });
    expect(list.find((r) => r.key === "leave")).toBeUndefined();
  });
});

describe("anticipo", () => {
  it("si toglie dall'ora di uscita e resta nel modello", () => {
    const early = { ...plan, todos: [{ text: "Prepara lo zaino", before: 0, when: "leave" as const, early: 30 }] };
    const [first] = planReminders(event, 4, early).filter((r) => r.text === "Prepara lo zaino");
    expect(first).toMatchObject({ day: 4, time: "09:00", early: 30 });
  });

  it("può finire al giorno prima", () => {
    const early = { ...plan, todos: [{ text: "Zaino", before: 0, when: "event" as const, early: 660 }] };
    expect(planReminders(event, 4, early).find((r) => r.text === "Zaino")).toMatchObject({ day: 3, time: "23:00" });
  });
});
