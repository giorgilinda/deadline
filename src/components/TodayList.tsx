"use client";

import React from "react";
import { formatDate, toISODate, todayItems } from "@/lib/deadline";
import { useDeadlineStore } from "@/store/useDeadlineStore";

/** Le 1–3 voci di oggi, condivise tra home e widget. */
export const TodayList: React.FC = () => {
  const deadlines = useDeadlineStore((s) => s.deadlines);
  const toggleStep = useDeadlineStore((s) => s.toggleStep);
  const items = todayItems(deadlines, toISODate(new Date()));

  if (items.length === 0) return <p className="muted">Niente per oggi.</p>;

  return (
    <ul className="list">
      {items.map((item) => (
        <li key={item.stepId ?? item.deadlineId}>
          <label className="row">
            {item.stepId && (
              <input
                type="checkbox"
                checked={false}
                onChange={() => toggleStep(item.deadlineId, item.stepId!)}
              />
            )}
            <span className="grow">
              {item.text} <span className="muted">· {item.deadlineTitle}</span>
              {item.overdue && (
                <span className="late"> in ritardo dal {formatDate(item.date)}</span>
              )}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
};
