import { dueReminders, localNow } from "../src/proto/notify";

const task = (id: string, day: number, time?: string, done = false) => ({
  id, day, time, done, area: "bambini" as const, group: "Picnic", text: "Preparare piatti",
});

describe("notifiche", () => {
  it("usa l'ora del fuso della persona", () => {
    expect(localNow(new Date("2026-12-29T23:30:00Z"), "Europe/Madrid")).toEqual({ date: "2026-12-30", time: "00:30" });
  });

  it("invia solo i promemoria di oggi, non fatti e appena scaduti", () => {
    const state = {
      savedOn: "2026-12-29", dues: [], jobs: [],
      tasks: [task("sera", 1), task("presto", 1, "08:00"), task("dopo", 1, "21:00"), task("fatto", 1, "19:00", true), task("ieri", 0)],
    };
    const due = dueReminders(state, { date: "2026-12-30", time: "19:05" });
    expect(due.map((r) => r.key)).toEqual(["sera|2026-12-30|19:00"]);
  });
});
