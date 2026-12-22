"use client";

import { useState } from "react";
import { useRouter } from "@crm/lib/navigation";
import { api, toast } from "@crm/lib/client";

export type SettingField = {
  key: string;
  label: string;
  type?: "text" | "number" | "toggle" | "textarea";
};

export function SettingsForm({
  id,
  fields,
  value,
  submitLabel = "Guardar alterações",
}: {
  id: string;
  fields: SettingField[];
  value: Record<string, unknown>;
  submitLabel?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields.map((f) => [
        f.key,
        value[f.key] === undefined || value[f.key] === null
          ? ""
          : String(value[f.key]),
      ]),
    ),
  );

  return (
    <form
      method="post"
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const next: Record<string, unknown> = { ...value };
        for (const f of fields) {
          const raw = state[f.key];
          next[f.key] =
            f.type === "number"
              ? raw === ""
                ? 0
                : Number(raw)
              : f.type === "toggle"
                ? raw === "true"
                : raw;
        }
        try {
          await api("settings", { method: "PATCH", id, body: { value: next } });
          toast("Definições guardadas.");
          router.refresh();
        } catch (err) {
          toast((err as Error).message, "err");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((f) => (
          <div
            key={f.key}
            className={f.type === "textarea" ? "sm:col-span-2" : ""}
          >
            {f.type === "toggle" ? (
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-input px-3 py-2.5">
                <span className="text-[12.5px] text-t2">{f.label}</span>
                <input
                  type="checkbox"
                  checked={state[f.key] === "true"}
                  onChange={(e) =>
                    setState((s) => ({
                      ...s,
                      [f.key]: e.target.checked ? "true" : "false",
                    }))
                  }
                  className="size-4 accent-[#7cfa27]"
                />
              </label>
            ) : (
              <>
                <label className="label" htmlFor={`s-${f.key}`}>
                  {f.label}
                </label>
                {f.type === "textarea" ? (
                  <textarea
                    id={`s-${f.key}`}
                    rows={3}
                    className="field resize-y"
                    value={state[f.key]}
                    onChange={(e) =>
                      setState((s) => ({ ...s, [f.key]: e.target.value }))
                    }
                  />
                ) : (
                  <input
                    id={`s-${f.key}`}
                    type={f.type ?? "text"}
                    className="field"
                    value={state[f.key]}
                    onChange={(e) =>
                      setState((s) => ({ ...s, [f.key]: e.target.value }))
                    }
                  />
                )}
              </>
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={busy}
          className="btn-primary px-4 py-2 text-[13px] disabled:opacity-60"
        >
          {busy ? "A guardar…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
