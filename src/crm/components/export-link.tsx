import { useState, type ReactNode } from "react";
import { listEntity } from "../lib/store";
import { csvText } from "../lib/records.mjs";
import { toast } from "../lib/client";
export function ExportLink({
  entity,
  children,
  className,
}: {
  entity: string;
  children: ReactNode;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const rows = await listEntity(
            entity === "leads" ? "contacts" : entity,
          );
          const url = URL.createObjectURL(
            new Blob([csvText(rows)], { type: "text/csv;charset=utf-8" }),
          );
          const a = document.createElement("a");
          a.href = url;
          a.download =
            "trata-" +
            entity +
            "-" +
            new Date().toISOString().slice(0, 10) +
            ".csv";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (e) {
          toast((e as Error).message, "err");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "A exportar…" : children}
    </button>
  );
}
