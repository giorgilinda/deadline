import React from "react";
import { type Areas, type Due } from "./data";

const DAY = 18;
const PAD = 8;
const CHIP = 170;
/** Giorni occupati da un'etichetta. */
const SPAN = Math.ceil((CHIP + 4) / DAY);

interface Props {
  dues: Due[];
  areas: Areas;
  dayName: (day: number) => string;
  onPick: (group: string) => void;
}

/** Mette ogni scadenza nella prima riga libera. */
function rows(items: Due[]): Due[][] {
  const result: Due[][] = [];
  for (const due of items) {
    const row = result.find((r) => due.day - r[r.length - 1].day >= SPAN);
    if (row) row.push(due);
    else result.push([due]);
  }
  return result;
}

/** Scadenze su una linea del tempo, una fascia per area. */
export default function Timeline({ dues, areas, dayName, onPick }: Props) {
  const weeks = Math.max(5, Math.ceil((Math.max(0, ...dues.map((d) => d.day)) + SPAN) / 7));
  const width = weeks * 7 * DAY + PAD * 2;

  return (
    <div className="lanes">
      <div style={{ width }}>
        <div className="weeks">
          {Array.from({ length: weeks }, (_, w) => (
            <span key={w} style={{ left: PAD + w * 7 * DAY }}>{w === 0 ? "Oggi" : `Fra ${w} sett.`}</span>
          ))}
        </div>
        <i className="now" />
        {Object.keys(areas).map((area) => {
          const items = dues.filter((d) => d.area === area).sort((a, b) => a.day - b.day);
          if (items.length === 0) return null;
          return (
            <div key={area} className="lane" style={{ "--area": areas[area].color } as React.CSSProperties}>
              <strong>{areas[area].name}</strong>
              {rows(items).map((row) => (
                <div key={row[0].group}>
                  {row.map((d) => (
                    <button key={d.group} onClick={() => onPick(d.group)} style={{ left: PAD + d.day * DAY, width: CHIP }} title={`${d.group} · ${dayName(d.day)}`}>
                      <b>{d.day}</b>
                      <span>{d.group}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
