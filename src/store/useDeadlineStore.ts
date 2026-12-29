import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Deadline } from "@/lib/deadline";

export interface BoardLink {
  id: string;
  label: string;
  url: string;
}

interface State {
  deadlines: Deadline[];
  links: BoardLink[];
  saveDeadline: (deadline: Deadline) => void;
  removeDeadline: (id: string) => void;
  toggleStep: (deadlineId: string, stepId: string) => void;
  addLink: (link: BoardLink) => void;
  removeLink: (id: string) => void;
}

/** Stato salvato in localStorage: resta sul dispositivo. */
export const useDeadlineStore = create<State>()(
  persist(
    (set) => ({
      deadlines: [],
      links: [],
      saveDeadline: (deadline) =>
        set((s) => ({
          deadlines: [
            ...s.deadlines.filter((d) => d.id !== deadline.id),
            deadline,
          ].sort((a, b) => a.due.localeCompare(b.due)),
        })),
      removeDeadline: (id) =>
        set((s) => ({ deadlines: s.deadlines.filter((d) => d.id !== id) })),
      toggleStep: (deadlineId, stepId) =>
        set((s) => ({
          deadlines: s.deadlines.map((d) =>
            d.id !== deadlineId
              ? d
              : {
                  ...d,
                  steps: d.steps.map((step) =>
                    step.id === stepId ? { ...step, done: !step.done } : step
                  ),
                }
          ),
        })),
      addLink: (link) => set((s) => ({ links: [...s.links, link] })),
      removeLink: (id) =>
        set((s) => ({ links: s.links.filter((l) => l.id !== id) })),
    }),
    { name: "deadline-v0" }
  )
);
