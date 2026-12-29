import { dropGone } from "@/proto/confirm";

const task = (group: string, key?: string) => ({ id: group, key, group, area: "bambini", text: group, day: 1, done: false });
const due = (group: string, day: number) => ({ group, area: "bambini", day });

describe("dropGone", () => {
  const tasks = [task("vecchio", "soon"), task("resta", "soon"), task("passato", "soon"), task("mia")];
  const dues = [due("vecchio", 3), due("resta", 3), due("passato", -1), due("mia", 3)];

  it("toglie solo gli eventi da oggi in poi che non ci sono più", () => {
    const next = dropGone(tasks, dues, new Set(["resta"]))!;
    expect(next.tasks.map((t) => t.group)).toEqual(["resta", "passato", "mia"]);
    expect(next.dues.map((d) => d.group)).toEqual(["resta", "passato", "mia"]);
  });

  it("non cambia niente se gli eventi ci sono tutti", () => {
    expect(dropGone(tasks, dues, new Set(["vecchio", "resta"]))).toBeNull();
  });
});
