"use client";

import { useEffect, useState } from "react";
import Link from "@crm/lib/link";
import { useRouter } from "@crm/lib/navigation";
import { DEAL_STAGE, cn, compactEur, eur } from "@crm/lib/utils";
import { api, toast } from "@crm/lib/client";
import { IconArrowRight, IconCalendar, IconUsers } from "./icons";

export type KCard = {
  id: string;
  title: string;
  contact: string;
  contactId: string | null;
  property: string | null;
  propertyId: string | null;
  amount: number;
  commission: number;
  probability: number;
  agent: string;
  agentColor: string;
  closeDate: string | null;
  ageDays: number;
};

export type KColumn = {
  stage: string;
  label: string;
  color: string;
  cards: KCard[];
};

export function Kanban({
  columns,
  nextStages,
}: {
  columns: KColumn[];
  nextStages: Record<string, string[]>;
}) {
  const router = useRouter();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [local, setLocal] = useState(columns);
  useEffect(() => setLocal(columns), [columns]);

  async function move(cardId: string, stage: string) {
    const from = local.find((c) => c.cards.some((x) => x.id === cardId));
    if (!from || from.stage === stage) return;
    const card = from.cards.find((x) => x.id === cardId)!;
    setLocal((cols) =>
      cols.map((c) =>
        c.stage === from.stage
          ? { ...c, cards: c.cards.filter((x) => x.id !== cardId) }
          : c.stage === stage
            ? { ...c, cards: [...c.cards, card] }
            : c,
      ),
    );
    setBusy(cardId);
    try {
      await api("deals", { method: "PATCH", id: cardId, body: { stage } });
      toast(
        `Negócio movido para «${local.find((c) => c.stage === stage)?.label ?? stage}».`,
      );
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "err");
      setLocal(columns);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-4">
      {local.map((col) => {
        const total = col.cards.reduce((s, c) => s + c.amount, 0);
        return (
          <section
            key={col.stage}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(col.stage);
            }}
            onDragLeave={() => setOver((s) => (s === col.stage ? null : s))}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const id = e.dataTransfer.getData("text/plain") || dragId;
              if (id) move(id, col.stage);
            }}
            className={cn(
              "flex w-[286px] shrink-0 snap-start flex-col rounded-2xl border bg-base/40 transition",
              over === col.stage
                ? "border-accent/60 bg-accent/[0.05]"
                : "border-line/70",
            )}
          >
            <header className="flex items-center gap-2 border-b border-line/60 px-3 py-2.5">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: col.color }}
              />
              <h3 className="text-[13px] font-bold text-t1">{col.label}</h3>
              <span className="ml-auto rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] font-bold text-t3">
                {col.cards.length}
              </span>
            </header>
            <p className="px-3 py-1.5 text-[11px] font-semibold text-accent/90">
              {compactEur(total)} em carteira
            </p>

            <div className="flex min-h-[120px] flex-1 flex-col gap-2 px-2.5 pb-3">
              {col.cards.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line/70 px-3 py-6 text-center text-[11.5px] text-t5">
                  Arraste um negócio para aqui
                </p>
              ) : null}
              {col.cards.map((card) => (
                <article
                  key={card.id}
                  draggable={busy !== card.id}
                  onDragStart={(e) => {
                    setDragId(card.id);
                    e.dataTransfer.setData("text/plain", card.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd={() => setDragId(null)}
                  className={cn(
                    "card cursor-grab p-3 active:cursor-grabbing",
                    dragId === card.id && "opacity-40",
                    busy === card.id && "animate-pulse",
                  )}
                >
                  <p className="line-clamp-2 text-[12.5px] leading-snug font-semibold text-t1">
                    {card.title}
                  </p>
                  <div className="mt-2 space-y-1">
                    {card.contactId ? (
                      <Link
                        href={`/crm/leads/${card.contactId}`}
                        className="flex items-center gap-1.5 truncate text-[11.5px] text-t3 hover:text-accent"
                      >
                        <IconUsers width={12} height={12} /> {card.contact}
                      </Link>
                    ) : null}
                    {card.propertyId ? (
                      <Link
                        href={`/crm/imoveis/${card.propertyId}`}
                        className="flex items-center gap-1.5 truncate text-[11.5px] text-t3 hover:text-accent"
                      >
                        <span className="rounded bg-white/5 px-1 font-mono text-[10px]">
                          {card.property}
                        </span>
                      </Link>
                    ) : null}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line/60 pt-2">
                    <span className="text-[13px] font-extrabold text-accent">
                      {eur(card.amount)}
                    </span>
                    <span className="flex items-center gap-1 text-[10.5px] text-t4">
                      <IconCalendar width={11} height={11} />
                      {card.closeDate
                        ? new Date(card.closeDate).toLocaleDateString("pt-PT", {
                            day: "2-digit",
                            month: "short",
                          })
                        : "s/ data"}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/60">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${card.probability}%`,
                          background: col.color,
                        }}
                      />
                    </div>
                    <span className="text-[10.5px] font-bold text-t3">
                      {card.probability}%
                    </span>
                    <span
                      className="grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-bold"
                      style={{
                        background: `${card.agentColor}1f`,
                        color: card.agentColor,
                      }}
                      title={card.agent}
                    >
                      {card.agent
                        .split(" ")
                        .slice(0, 2)
                        .map((p) => p[0])
                        .join("")}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {(nextStages[col.stage] ?? []).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => move(card.id, st)}
                        className="inline-flex items-center gap-1 rounded-md border border-line px-1.5 py-0.5 text-[10px] font-medium text-t3 transition hover:border-accent/50 hover:text-accent"
                      >
                        <IconArrowRight width={10} height={10} />{" "}
                        {DEAL_STAGE[st]?.label ?? st}
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
