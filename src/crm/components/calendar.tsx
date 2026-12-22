"use client";

import Link from "@crm/lib/link";
import { useMemo, useState } from "react";
import { cn } from "@crm/lib/utils";
import { IconChevronLeft, IconChevronRight } from "./icons";

export type CalEvent = {
  id: string;
  iso: string;
  time?: string;
  title: string;
  sub?: string;
  kind: string;
  color: string;
  href: string;
};

const WEEK = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const key = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function Calendar({ events }: { events: CalEvent[] }) {
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState<string | null>(key(new Date()));

  const byDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const e of events) {
      const k = e.iso.slice(0, 10);
      map.set(k, [...(map.get(k) ?? []), e]);
    }
    for (const list of map.values())
      list.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
    return map;
  }, [events]);

  const grid = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const startOffset = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - startOffset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const todayKey = key(new Date());
  const selectedEvents = selected ? (byDay.get(selected) ?? []) : [];

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line/70 px-4 py-3">
          <h3 className="text-sm font-bold text-t1">
            {MONTHS[cursor.getMonth()]}{" "}
            <span className="text-accent">{cursor.getFullYear()}</span>
          </h3>
          <span className="ml-2 rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-t3">
            {events.length} eventos no mês
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              className="btn-ghost px-2 py-1.5"
              onClick={() =>
                setCursor(
                  new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1),
                )
              }
              aria-label="Mês anterior"
            >
              <IconChevronLeft width={15} height={15} />
            </button>
            <button
              className="btn-ghost px-3 py-1.5 text-xs"
              onClick={() => setCursor(new Date())}
            >
              Hoje
            </button>
            <button
              className="btn-ghost px-2 py-1.5"
              onClick={() =>
                setCursor(
                  new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1),
                )
              }
              aria-label="Mês seguinte"
            >
              <IconChevronRight width={15} height={15} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-line/60 bg-white/[0.02]">
          {WEEK.map((w) => (
            <span
              key={w}
              className="px-2 py-1.5 text-center text-[10.5px] font-bold uppercase tracking-wider text-t5"
            >
              {w}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {grid.map((d) => {
            const k = key(d);
            const list = byDay.get(k) ?? [];
            const outside = d.getMonth() !== cursor.getMonth();
            return (
              <button
                key={k}
                type="button"
                onClick={() => setSelected(k)}
                className={cn(
                  "min-h-[86px] border-b border-r border-line/40 p-1.5 text-left align-top transition",
                  outside && "bg-black/20",
                  selected === k &&
                    "bg-accent/[0.07] ring-1 ring-accent/40 ring-inset",
                  k === todayKey && "bg-accent/[0.04]",
                )}
              >
                <span
                  className={cn(
                    "mb-1 inline-grid size-5 place-items-center rounded-full text-[10.5px] font-bold",
                    k === todayKey
                      ? "bg-accent text-[#06210a]"
                      : outside
                        ? "text-t5"
                        : "text-t3",
                  )}
                >
                  {d.getDate()}
                </span>
                <span className="space-y-0.5">
                  {list.slice(0, 2).map((e) => (
                    <span
                      key={e.id}
                      className="block truncate rounded px-1 py-0.5 text-[9.5px] font-medium"
                      style={{ background: `${e.color}1f`, color: e.color }}
                    >
                      {e.time ? `${e.time} ` : ""}
                      {e.title}
                    </span>
                  ))}
                  {list.length > 2 ? (
                    <span className="block px-1 text-[9.5px] text-t4">
                      +{list.length - 2} mais
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card h-fit overflow-hidden">
        <div className="border-b border-line/70 px-4 py-3">
          <h3 className="text-sm font-bold text-t1">
            {selected
              ? new Date(`${selected}T12:00:00`).toLocaleDateString("pt-PT", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })
              : "Selecione um dia"}
          </h3>
          <p className="text-[11.5px] text-t4">
            {selectedEvents.length} compromissos
          </p>
        </div>
        <ul className="max-h-[520px] divide-y divide-line/50 overflow-y-auto">
          {selectedEvents.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-t4">
              Sem eventos neste dia.
            </li>
          ) : null}
          {selectedEvents.map((e) => (
            <li key={e.id}>
              <Link
                href={e.href}
                className="flex gap-3 px-4 py-3 transition hover:bg-white/[0.03]"
              >
                <span
                  className="w-11 shrink-0 text-[11.5px] font-bold"
                  style={{ color: e.color }}
                >
                  {e.time ?? "—"}
                </span>
                <span
                  className="h-auto w-px shrink-0 rounded"
                  style={{ background: `${e.color}55` }}
                />
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-medium text-t1">
                    {e.title}
                  </span>
                  <span className="block truncate text-[11px] text-t4">
                    {e.kind}
                    {e.sub ? ` · ${e.sub}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
