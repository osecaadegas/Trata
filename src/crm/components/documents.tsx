import { useState, type ReactNode } from "react";
import { supabase } from "../../lib/supabase";
import { useCrm } from "../lib/context";
import { api, toast } from "../lib/client";
import { Modal } from "./forms";
import { DOC_TYPES } from "../lib/fields";
export function DocumentLink({
  url,
  children,
  className,
}: {
  url: string | null;
  children: ReactNode;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={!url || busy}
      onClick={async () => {
        if (!url) return;
        setBusy(true);
        try {
          if (url.startsWith("storage://crm-documents/")) {
            const { data, error } = await supabase.storage
              .from("crm-documents")
              .createSignedUrl(
                url.slice("storage://crm-documents/".length),
                60,
              );
            if (error) throw error;
            window.open(data.signedUrl, "_blank", "noopener,noreferrer");
          } else if (url.startsWith("https://"))
            window.open(url, "_blank", "noopener,noreferrer");
          else throw new Error("Ligação inválida.");
        } catch (e) {
          toast((e as Error).message, "err");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "A abrir…" : children}
    </button>
  );
}
export function UploadDocumentButton() {
  const { core } = useCrm();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [kind, setKind] = useState("negocio");
  const related =
    kind === "imovel"
      ? core.properties
      : kind === "contacto"
        ? core.contacts
        : kind === "avaliacao"
          ? core.valuations
          : core.deals;
  return (
    <>
      <button
        type="button"
        className="btn-primary px-4 py-2 text-sm"
        onClick={() => setOpen(true)}
      >
        Carregar ficheiro
      </button>
      <Modal
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        title="Carregar documento privado"
        subtitle="Até 20 MB. Acesso reservado à equipa Trata."
      >
        <form
          method="post"
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget),
              file = form.get("file") as File;
            if (!file?.size) {
              toast("Selecione um ficheiro.", "err");
              return;
            }
            if (file.size > 20 * 1024 * 1024) {
              toast("O ficheiro excede 20 MB.", "err");
              return;
            }
            setBusy(true);
            const storagePath =
              crypto.randomUUID() +
              "/" +
              file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "_");
            let uploaded = false;
            try {
              const { error } = await supabase.storage
                .from("crm-documents")
                .upload(storagePath, file, { upsert: false });
              if (error) throw error;
              uploaded = true;
              const {
                data: { user },
              } = await supabase.auth.getUser();
              await api("documents", {
                body: {
                  name: String(form.get("name") || file.name),
                  type: String(form.get("type") || "outro"),
                  entityType: kind,
                  entityId: form.get("entityId") || null,
                  url: "storage://crm-documents/" + storagePath,
                  sizeKb: Math.ceil(file.size / 1024),
                  uploadedBy: core.userById.has(user?.id) ? user.id : null,
                  status: "valido",
                },
              });
              toast("Documento carregado.");
              setOpen(false);
            } catch (err) {
              if (uploaded)
                await supabase.storage
                  .from("crm-documents")
                  .remove([storagePath]);
              toast((err as Error).message, "err");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="label">
            Ficheiro
            <input
              className="field mt-1"
              type="file"
              name="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.txt"
              required
            />
          </label>
          <label className="label">
            Nome (opcional)
            <input className="field mt-1" name="name" />
          </label>
          <label className="label">
            Tipo
            <select className="field mt-1" name="type" defaultValue="outro">
              {DOC_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="label">
            Associado a
            <select
              className="field mt-1"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="negocio">Negócio</option>
              <option value="imovel">Imóvel</option>
              <option value="contacto">Contacto</option>
              <option value="avaliacao">Avaliação</option>
            </select>
          </label>
          <label className="label">
            Registo
            <select className="field mt-1" name="entityId" key={kind} required>
              <option value="">Selecionar…</option>
              {related.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name || r.title || r.requestAddress}
                </option>
              ))}
            </select>
          </label>
          <button className="btn-primary px-5 py-3" disabled={busy}>
            {busy ? "A carregar…" : "Guardar documento"}
          </button>
        </form>
      </Modal>
    </>
  );
}
