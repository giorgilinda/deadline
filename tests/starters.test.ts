import { sampleState, withoutSamples } from "@/proto/state";
import { withReadyLists } from "@/proto/plan";
import { localizeSamples, localizeTemplates } from "@/proto/starters";

describe("modelli iniziali ed esempi", () => {
  it("si traducono e tornano in italiano", () => {
    const it = withReadyLists({});
    const en = localizeTemplates(it, "en");
    expect(Object.keys(en)).toEqual(["school party", "classmate's birthday", "holiday activities", "job interview"]);
    expect(localizeTemplates(en, "it")).toEqual(it);
  });

  it("un modello modificato resta com'è", () => {
    const [key, plan] = Object.entries(withReadyLists({}))[0];
    const mine = { [key]: { ...plan, bring: ["Torta"] } };
    expect(localizeTemplates(mine, "en")).toEqual(mine);
  });

  it("gli esempi tradotti non finiscono nell'account", () => {
    const state = sampleState("2026-12-29");
    const en = { ...state, ...localizeSamples(state.tasks, state.dues, "en") };
    expect(en.tasks[0]).toMatchObject({ text: "Buy plates and cups", group: "School party" });
    expect(withoutSamples(en).dues).toEqual([]);
  });
});
