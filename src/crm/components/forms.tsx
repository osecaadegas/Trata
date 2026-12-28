import { useAuth } from "../../context/AuthContext";
import { useFormDraft } from "../../hooks/useFormDraft";
import FormDraftNotice from "../../components/FormDraftNotice";
("use client");

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "@crm/lib/navigation";
import {
  api,
  toast,
  toDateInput,
  toLocalInput,
  type EntityKey,
  type Field,
} from "@crm/lib/client";
import { cn } from "@crm/lib/utils";
import { IconCheck, IconEdit, IconPlus, IconTrash, IconX } from "./icons";

/* ------------------------------------------------------------------ modal */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:p-8">
      <div
        className={cn(
          "card animate-fade-up my-auto w-full glow-ring",
          wide ? "max-w-4xl" : "max-w-2xl",
        )}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-t1">{title}</h3>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-t4">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line p-1.5 text-t4 transition hover:border-danger/40 hover:text-danger"
            aria-label="Fechar"
          >
            <IconX width={16} height={16} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- form */

type Row = Record<string, unknown>;

function toInput(field: Field, value: unknown): string {
  if (value === null || value === undefined) return "";
  if (field.type === "datetime-local") return toLocalInput(value as string);
  if (field.type === "date") return toDateInput(value as string);
  if (field.type === "tags")
    return Array.isArray(value)
      ? (value as string[]).join(", ")
      : String(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

export function EntityForm({
  entity,
  fields,
  method = "POST",
  id,
  initialValues,
  submitLabel,
  onClose,
  onSuccess,
  title,
}: {
  entity: EntityKey;
  fields: Field[];
  method?: "POST" | "PATCH";
  id?: string;
  initialValues?: Row;
  submitLabel?: string;
  onClose?: () => void;
  onSuccess?: () => void;
  title?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const draftContext =
    id ||
    JSON.stringify(
      Object.entries(initialValues || {})
        .filter(([key]) => key.endsWith("Id") || key === "type")
        .sort(([a], [b]) => a.localeCompare(b)),
    );
  const [values, setValues, draft] = useFormDraft({
    userId: user?.id,
    scope: "crm:" + entity,
    record: method + ":" + draftContext,
    initialValue: () => {
      const init: Record<string, string> = {};
      for (const f of fields)
        init[f.name] = toInput(f, initialValues?.[f.name]);
      return init;
    },
  });

  const set = (name: string, v: string) =>
    setValues((s) => ({ ...s, [name]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const body: Record<string, unknown> = {};
    for (const f of fields) {
      const v = values[f.name];
      if (f.type === "checkbox") body[f.name] = v === "true";
      else if (f.type === "number") body[f.name] = v === "" ? null : Number(v);
      else body[f.name] = v ?? "";
    }
    try {
      await api(entity, { method, id, body });
      draft.clear();
      toast(
        method === "POST"
          ? `${title ?? "Registo"} criado com sucesso.`
          : "Alterações guardadas.",
      );
      onSuccess?.();
      onClose?.();
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <FormDraftNotice draft={draft} disabled={busy} className="text-t3" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => {
          const span =
            f.span === 3
              ? "sm:col-span-2 lg:col-span-3"
              : f.span === 2
                ? "sm:col-span-2"
                : "";
          const value = values[f.name] ?? "";
          return (
            <div key={f.name} className={cn("min-w-0", span)}>
              {f.type === "checkbox" ? (
                <label className="flex cursor-pointer items-center gap-2 pt-5 text-sm text-t2">
                  <input
                    type="checkbox"
                    checked={value === "true"}
                    onChange={(e) =>
                      set(f.name, e.target.checked ? "true" : "false")
                    }
                    className="size-4 accent-[#7cfa27]"
                  />
                  {f.label}
                </label>
              ) : f.type === "textarea" ? (
                <>
                  <label className="label" htmlFor={f.name}>
                    {f.label}
                  </label>
                  <textarea
                    id={f.name}
                    rows={3}
                    className="field resize-y"
                    placeholder={f.placeholder}
                    value={value}
                    required={f.required}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                  {f.hint ? (
                    <p className="mt-1 text-[11px] text-t5">{f.hint}</p>
                  ) : null}
                </>
              ) : f.type === "select" ? (
                <>
                  <label className="label" htmlFor={f.name}>
                    {f.label}
                  </label>
                  <select
                    id={f.name}
                    className="field"
                    value={value}
                    required={f.required}
                    onChange={(e) => set(f.name, e.target.value)}
                  >
                    <option value="">— selecionar —</option>
                    {(f.options ?? []).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  {f.hint ? (
                    <p className="mt-1 text-[11px] text-t5">{f.hint}</p>
                  ) : null}
                </>
              ) : (
                <>
                  <label className="label" htmlFor={f.name}>
                    {f.label}
                  </label>
                  <input
                    id={f.name}
                    type={f.type ?? "text"}
                    className="field"
                    placeholder={f.placeholder}
                    value={value}
                    required={f.required}
                    step={f.step}
                    min={f.min}
                    max={f.max}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                  {f.hint ? (
                    <p className="mt-1 text-[11px] text-t5">{f.hint}</p>
                  ) : null}
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-line/70 pt-4">
        {onClose ? (
          <button
            type="button"
            className="btn-ghost px-4 py-2 text-sm"
            onClick={onClose}
          >
            Cancelar
          </button>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="btn-primary px-4 py-2 text-sm disabled:opacity-60"
        >
          {busy
            ? "A guardar…"
            : (submitLabel ??
              (method === "POST" ? "Criar registo" : "Guardar alterações"))}
        </button>
      </div>
    </form>
  );
}

/* ----------------------------------------------------------- botões CRUD */

export function CreateButton({
  entity,
  label,
  fields,
  defaults,
  wide,
  compact,
  title,
}: {
  entity: EntityKey;
  label: string;
  fields: Field[];
  defaults?: Row;
  wide?: boolean;
  compact?: boolean;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "btn-primary inline-flex items-center gap-1.5 text-sm",
          compact ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2",
        )}
      >
        <IconPlus width={15} height={15} />
        {label}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title ?? label}
        subtitle="Os dados ficam ligados a toda a estrutura do CRM."
        wide={wide}
      >
        <EntityForm
          entity={entity}
          fields={fields}
          initialValues={defaults}
          title={title ?? label}
          onClose={() => setOpen(false)}
        />
      </Modal>
    </>
  );
}

export function EditButton({
  entity,
  fields,
  row,
  label = "Editar",
  wide,
  title,
}: {
  entity: EntityKey;
  fields: Field[];
  row: Row;
  label?: string;
  wide?: boolean;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-t3 transition hover:border-accent/40 hover:text-accent"
      >
        <IconEdit width={14} height={14} />
        {label}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title ?? label}
        wide={wide}
      >
        <EntityForm
          entity={entity}
          method="PATCH"
          id={String(row.id)}
          fields={fields}
          initialValues={row}
          title={title ?? label}
          onClose={() => setOpen(false)}
        />
      </Modal>
    </>
  );
}

export function DeleteButton({
  entity,
  id,
  confirmText,
}: {
  entity: EntityKey;
  id: string;
  confirmText?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm(confirmText ?? "Eliminar este registo?")) return;
        setBusy(true);
        try {
          await api(entity, { method: "DELETE", id });
          toast("Registo eliminado.");
          router.refresh();
        } catch (e) {
          toast((e as Error).message, "err");
        } finally {
          setBusy(false);
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-t3 transition hover:border-danger/40 hover:text-danger"
    >
      <IconTrash width={14} height={14} />
    </button>
  );
}

/** Alteração rápida de estado (select inline) — usada em tabelas e kanban. */
export function InlineSelect({
  entity,
  id,
  field,
  value,
  options,
  className,
  onChange,
}: {
  entity: EntityKey;
  id: string;
  field: string;
  value: string;
  options: { value: string; label: string }[];
  className?: string;
  onChange?: (v: string) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <select
      disabled={busy}
      value={value}
      onChange={async (e) => {
        const next = e.target.value;
        setBusy(true);
        onChange?.(next);
        try {
          await api(entity, { method: "PATCH", id, body: { [field]: next } });
          toast("Estado atualizado.");
          router.refresh();
        } catch (err) {
          toast((err as Error).message, "err");
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className={cn(
        "field cursor-pointer !px-2 !py-1 text-xs",
        busy && "opacity-60",
        className,
      )}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function ToggleDone({
  entity,
  id,
  done,
  onDone,
}: {
  entity: EntityKey;
  id: string;
  done: boolean;
  onDone?: () => void;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await api(entity, {
            method: "PATCH",
            id,
            body: { status: done ? "pendente" : "concluida" },
          });
          toast(done ? "Reaberta." : "Concluída ✔");
          onDone?.();
          router.refresh();
        } catch (e) {
          toast((e as Error).message, "err");
        }
      }}
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-md border transition",
        done
          ? "border-accent/50 bg-accent/20 text-accent"
          : "border-line text-transparent hover:border-accent/50 hover:text-accent/60",
      )}
      title={done ? "Reabrir" : "Marcar como concluída"}
    >
      <IconCheck width={14} height={14} />
    </button>
  );
}
