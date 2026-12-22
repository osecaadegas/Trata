"use client";

import { useState } from "react";
import { cn } from "@crm/lib/utils";
import { IconChevronLeft, IconChevronRight, IconPin } from "./icons";

export function Gallery({
  photos,
  title,
}: {
  photos: string[];
  title: string;
}) {
  const [i, setI] = useState(0);
  const list = photos.length ? photos : [];
  if (!list.length) {
    return (
      <div className="grid aspect-[16/10] place-items-center rounded-2xl border border-line/70 bg-input text-t5">
        <IconPin width={32} height={32} />
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-line/70 bg-input">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={list[i]} alt={title} className="size-full object-cover" />
        {list.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => setI((v) => (v - 1 + list.length) % list.length)}
              className="absolute top-1/2 left-3 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/60 text-t1 opacity-0 backdrop-blur transition group-hover:opacity-100"
              aria-label="Anterior"
            >
              <IconChevronLeft width={18} height={18} />
            </button>
            <button
              type="button"
              onClick={() => setI((v) => (v + 1) % list.length)}
              className="absolute top-1/2 right-3 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/60 text-t1 opacity-0 backdrop-blur transition group-hover:opacity-100"
              aria-label="Seguinte"
            >
              <IconChevronRight width={18} height={18} />
            </button>
            <span className="absolute right-3 bottom-3 rounded-lg bg-black/70 px-2 py-1 text-[11px] font-semibold text-t1 backdrop-blur">
              {i + 1} / {list.length}
            </span>
          </>
        ) : null}
      </div>
      {list.length > 1 ? (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {list.map((src, idx) => (
            <button
              key={src}
              type="button"
              onClick={() => setI(idx)}
              className={cn(
                "h-16 w-24 shrink-0 overflow-hidden rounded-lg border transition",
                idx === i
                  ? "border-accent"
                  : "border-line/70 opacity-70 hover:opacity-100",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
