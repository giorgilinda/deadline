import React from "react";
import { areaInfo, type Areas, type Task } from "./data";

const FIRST = 7;
const LAST = 22;
const HOUR = 40;

/** La giornata a ore, a fianco dell'elenco (solo schermi larghi). */
export default function Schedule({ tasks, areas }: { tasks: Task[]; areas: Areas }) {
  return (
    <aside className="schedule" aria-label="Orario di oggi">
      <strong>Orario</strong>
      <div className="hours">
        {Array.from({ length: LAST - FIRST + 1 }, (_, i) => <span key={i}>{String(FIRST + i).padStart(2, "0")}:00</span>)}
        {tasks.filter((t) => t.time).map((t) => {
          const [h, m] = (t.time as string).split(":").map(Number);
          const top = Math.min(Math.max(h + m / 60 - FIRST, 0), LAST - FIRST) * HOUR;
          return (
            <div key={t.id} style={{ top, "--area": areaInfo(areas, t.area).color } as React.CSSProperties}>
              {t.time} {t.text}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
