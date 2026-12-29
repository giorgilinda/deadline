import { TEMPLATES, addDays, draftSteps, todayItems, type Deadline } from "@/lib/deadline";
import { toICS } from "@/lib/ics";

let n = 0;
const id = () => `id${n++}`;

describe("date e bozze", () => {
  it("somma i giorni attraverso mesi e anni", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("sposta a oggi i passi che cadrebbero nel passato", () => {
    const steps = draftSteps(TEMPLATES[0], "2027-01-05", "2026-12-29", id);
    expect(steps.map((s) => s.date)).toEqual(["2026-12-29", "2026-12-29", "2027-01-03"]);
  });
});

describe("voci di oggi", () => {
  const step = (sid: string, date: string, done = false) => ({ id: sid, text: sid, date, done });
  const deadlines: Deadline[] = [
    {
      id: "a",
      title: "A",
      due: "2027-02-01",
      steps: [
        step("futuro", "2027-01-30"),
        step("oggi", "2026-12-29"),
        step("fatto", "2026-12-01", true),
        step("vecchio", "2026-12-20"),
      ],
    },
    { id: "b", title: "B", due: "2026-12-29", steps: [] },
    { id: "c", title: "C", due: "2027-01-10", steps: [step("c1", "2026-12-28")] },
  ];

  it("mostra al massimo 3 voci, le più vecchie per prime", () => {
    const items = todayItems(deadlines, "2026-12-29");
    expect(items.map((i) => i.text)).toEqual(["vecchio", "c1", "oggi"]);
    expect(items.map((i) => i.overdue)).toEqual([true, true, false]);
  });

  it("include una scadenza di oggi senza passi", () => {
    expect(todayItems(deadlines, "2026-12-29", 10).map((i) => i.deadlineId)).toContain("b");
  });
});

describe("ics", () => {
  const ics = toICS(
    {
      id: "d",
      title: "Tasse, F24; modulo " + "molto ".repeat(20) + "lungo",
      due: "2026-12-31",
      steps: [{ id: "s", text: "Compilare", date: "2026-12-30", done: false }],
    },
    new Date("2026-12-29T10:00:00.000Z")
  );

  it("crea un evento per passo e uno per la scadenza", () => {
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101");
    expect(ics).toContain("DTSTAMP:20261229T100000Z");
  });

  it("fa l'escape del testo e spezza le righe lunghe", () => {
    expect(ics).toContain("Tasse\\, F24\\;");
    for (const line of ics.split("\r\n")) {
      expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    }
  });
});
