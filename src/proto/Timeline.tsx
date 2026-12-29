import React from "react";
import { AREAS, type Area, type Due } from "./data";

const DAY = 18;
const PAD = 8;

interface Props {
  dues: Due[];
  dayName: (day: number) => string;
  onPick: (group: string) => void;
}

/** Scadenze su una linea del tempo, una fascia per area. */
export default function Timeline({ dues, dayName, onPick }: Props) {
  const weeks = Math.max(5, Math.ceil((Math.max(0, ...dues.map((d) => d.day)) + 10) / 7));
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
        {(Object.keys(AREAS) as Area[]).map((area) => {
          const items = dues.filter((d) => d.area === area).sort((a, b) => a.day - b.day);
          if (items.length === 0) return null;
          return (
            <div key={area} className="lane" style={{ "--area": AREAS[area].color } as React.CSSProperties}>
              <strong>{AREAS[area].name}</strong>
              {items.map((d) => (
                <div key={d.group}>
                  <button onClick={() => onPick(d.group)} style={{ left: PAD + d.day * DAY }} title={d.group}>
                    <b>{d.day}</b>
                    <span>{d.group}<br />{dayName(d.day)}</span>
                  </button>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
