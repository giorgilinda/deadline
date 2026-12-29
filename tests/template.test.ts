import { applyTemplate, oldTemplates, planReminders, suggestPlan, templateFrom } from "@/proto/plan";

const event = { id: "1", title: "Compleanno di Julian", date: "2027-01-02", time: "10:00", place: "Parco" };

describe("templateFrom", () => {
  it("porta nel modello cose, luogo e le modifiche fatte sui promemoria", () => {
    const plan = { ...suggestPlan(event), bring: ["Regalo", "Guanti"] };
    const reminders = planReminders(event, 5, plan);
    const edited = [{ key: "prepare", text: "Incartare il regalo", day: 3, edited: true }];
    const template = templateFrom(plan, 5, reminders, edited, ["check"]);

    const other = { ...event, id: "2", title: "Festa di Mia", place: "" };
    const applied = applyTemplate(suggestPlan(other), template);
    const next = planReminders(other, 10, applied);

    expect(applied.bring).toEqual(["Regalo", "Guanti"]);
    expect(applied.place).toBe("Parco");
    expect(next.find((r) => r.key === "check")).toBeUndefined();
    expect(next.find((r) => r.key === "prepare")).toMatchObject({ text: "Incartare il regalo", day: 8 });
  });

  it("il modello resta online e le scelte di un evento non sono modelli", () => {
    const plan = { ...suggestPlan(event), online: true };
    const template = templateFrom(plan, 1, [], [], []);
    expect(applyTemplate(suggestPlan(event), template).online).toBe(true);
    expect(Object.keys(oldTemplates({ a: plan, b: template }))).toEqual(["b"]);
  });
});
