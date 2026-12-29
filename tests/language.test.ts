import { groupLabel, setLang } from "@/proto/i18n";
import { confirmGroups } from "@/proto/confirm";
import { planReminders, suggestPlan } from "@/proto/plan";
import { localizeAreas, translateTasks } from "@/proto/translate";
import { DEFAULT_AREAS } from "@/proto/data";

const event = { id: "1", title: "Picnic", date: "2027-01-05", time: "12:00", place: "Parco" };
const tasksIn = (lang: "it" | "en") => {
  setLang(lang);
  const reminders = planReminders(event, 7, suggestPlan(event));
  return confirmGroups([], [], [{ group: "Picnic · 5 gen", area: "bambini", day: 7, reminders }]).tasks;
};
afterAll(() => setLang("it"));

describe("lingua", () => {
  it("traducendo i promemoria si ottiene ciò che l'app creerebbe in quella lingua", () => {
    const it = tasksIn("it");
    const en = tasksIn("en");
    expect(translateTasks(it, {}, "en")).toEqual(en);
    expect(translateTasks(en, {}, "it")).toEqual(it);
  });

  it("non tocca i testi modificati a mano", () => {
    const edited = tasksIn("it").map((t) => ({ ...t, edited: true }));
    expect(translateTasks(edited, {}, "en")).toEqual(edited);
  });

  it("traduce le aree di partenza e il mese del gruppo, non i nomi scelti", () => {
    const areas = { ...DEFAULT_AREAS, lavoro: { name: "Ufficio", color: "#000" } };
    expect(Object.values(localizeAreas(areas, "en")).map((a) => a.name)).toEqual(["Projects", "Ufficio", "Kids", "Holidays"]);
    expect(groupLabel("Picnic · 5 gen", "en")).toBe("Picnic · 5 Jan");
  });
});
