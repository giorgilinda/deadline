import { confirmGroups } from "@/proto/confirm";

const reminder = (key: string) => ({ key, text: key, day: 1 });
const list = [{ group: "Festa", area: "bambini", day: 3, reminders: [reminder("a"), reminder("b")] }];

describe("confirmGroups", () => {
  it("non riporta i promemoria eliminati e non sovrascrive quelli modificati", () => {
    const tasks = [{ id: "Festa-a", key: "a", group: "Festa", area: "bambini", text: "cambiato", day: 2, done: true, edited: true }];
    const next = confirmGroups(tasks, [{ group: "Festa", area: "bambini", day: 3, removed: ["b"] }], list);
    expect(next.tasks.map((t) => t.text)).toEqual(["cambiato"]);
    expect(next.dues[0].removed).toEqual(["b"]);
  });
});
