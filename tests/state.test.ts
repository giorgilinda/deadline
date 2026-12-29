import { rebase, sampleState, withoutSamples } from "../src/proto/state";

describe("dati salvati", () => {
  it("sposta i giorni quando passa il tempo", () => {
    const state = rebase(sampleState("2026-12-29"), "2027-01-01");
    expect(state.savedOn).toBe("2027-01-01");
    expect(state.tasks[0].day).toBe(-3);
    expect(state.dues[0].day).toBe(0);
  });

  it("non copia gli esempi nell'account, ma tiene le cose aggiunte", () => {
    const sample = sampleState("2026-12-29");
    const mine = { id: "mia-1", area: "bambini" as const, group: "Festa a scuola", text: "Torta", day: 1, done: false };
    const state = withoutSamples({ ...sample, tasks: [...sample.tasks, mine] });
    expect(state.tasks).toEqual([mine]);
    expect(state.dues.map((d) => d.group)).toEqual(["Festa a scuola"]);
    expect(state.jobs).toEqual([]);
  });
});
