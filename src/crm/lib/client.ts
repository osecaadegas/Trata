import { saveEntity } from "./store";
("use client");

import type { EntityKey } from "./fields";

export type { Field, FieldOption, EntityKey } from "./fields";

export async function api<T = { ok: boolean; row?: Record<string, unknown> }>(
  entity: EntityKey | "settings",
  opts: {
    method?: "POST" | "PATCH" | "DELETE";
    id?: string;
    body?: Record<string, unknown>;
  } = {},
): Promise<T> {
  return (await saveEntity(entity, opts)) as T;
}

export function toast(message: string, kind: "ok" | "err" = "ok") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("crm-toast", { detail: { message, kind } }),
  );
}

export const toLocalInput = (v: Date | string | null | undefined) => {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const toDateInput = (v: Date | string | null | undefined) => {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
