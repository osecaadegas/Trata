import { useState, type FormEvent } from "react";
import { api, toast, toDateInput } from "@crm/lib/client";
import { PROJECT_STATUSES } from "@crm/lib/fields";
import { parseCoords } from "@crm/lib/ponto";
import { Modal } from "./forms";
import { IconEdit, IconPlus } from "./icons";

const text = (v: unknown) => (v == null ? "" : String(v));

function ProjectForm({ row, properties, onClose }: { row?: any; properties: any[]; onClose: () => void }) {
  const [v, setV] = useState({
    name: text(row?.name),
    status: text(row?.status || "em_curso"),
    clientName: text(row?.clientName),
    propertyId: text(row?.propertyId),
    address: text(row?.address),
    place: row?.latitude != null ? `${Number(row.latitude)}, ${Number(row.longitude)}` : "",
    radiusM: text(row?.radiusM || 200),
    startDate: toDateInput(row?.startDate),
    endDate: toDateInput(row?.endDate),
    budget: text(row?.budget),
    description: text(row?.description),
  });
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: any) => setV((s) => ({ ...s, [k]: e.target.value }));
  const coords = parseCoords(v.place);
  const here = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => setV((s) => ({ ...s, place: `${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}` })),
      () => toast("Não foi possível obter a localização deste aparelho.", "err"),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (v.place.trim() && !coords) return toast("Não consegui ler o ponto no mapa. Cole as coordenadas, por exemplo 41.5350, -8.4408.", "err");
    setBusy(true);
    const { place, ...body } = v;
    try {
      await api("projects", {
        method: row ? "PATCH" : "POST",
        id: row?.id,
        body: { ...body, latitude: coords?.lat ?? null, longitude: coords?.lng ?? null },
      });
      toast(row ? "Projeto guardado." : "Projeto criado.");
      onClose();
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }
  const field = (k: keyof typeof v, label: string, props: any = {}) => (
    <div className={props.wide ? "sm:col-span-2" : ""}>
      <label className="label" htmlFor={"pj-" + k}>{label}</label>
      <input id={"pj-" + k} className="field" value={v[k]} onChange={set(k)} {...{ ...props, wide: undefined }} />
    </div>
  );
  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {field("name", "Nome do projeto", { required: true, wide: true, placeholder: "Ex.: Apartamento Rua do Souto" })}
        <div>
          <label className="label" htmlFor="pj-status">Estado</label>
          <select id="pj-status" className="field" value={v.status} onChange={set("status")}>
            {PROJECT_STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        {field("clientName", "Cliente ou proprietário")}
        <div className="sm:col-span-2">
          <label className="label" htmlFor="pj-property">Imóvel ligado (opcional)</label>
          <select id="pj-property" className="field" value={v.propertyId} onChange={set("propertyId")}>
            <option value="">Nenhum</option>
            {properties.map((p) => <option key={p.id} value={p.id}>{p.reference} · {p.title}</option>)}
          </select>
        </div>
        {field("address", "Morada que o trabalhador vê", { wide: true })}
        <div className="sm:col-span-2">
          <label className="label" htmlFor="pj-place">Ponto no mapa</label>
          <div className="flex gap-2">
            <input id="pj-place" className="field" value={v.place} onChange={set("place")} placeholder="Coordenadas ou link do Google Maps" />
            <button type="button" className="btn-ghost shrink-0 px-3 text-xs" onClick={here}>Estou na obra</button>
          </div>
          <p className="mt-1 text-[11px] text-t4">
            {coords ? <>Ponto reconhecido. <a className="text-accent" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`}>Ver no mapa</a></>
              : v.place.trim() ? "Ainda não reconheço este ponto. Os links curtos não servem: no Google Maps, carregue com o botão direito no local e copie as coordenadas."
              : "Sem este ponto, não é possível saber se a picagem foi feita na obra."}
          </p>
        </div>
        {field("radiusM", "Distância aceite à volta (metros)", { type: "number", min: 50, max: 5000, required: true })}
        {field("budget", "Orçamento sem IVA (€)", { type: "number", min: 0, step: "0.01" })}
        {field("startDate", "Início", { type: "date" })}
        {field("endDate", "Fim previsto", { type: "date", min: v.startDate || undefined })}
        <div className="sm:col-span-2">
          <label className="label" htmlFor="pj-description">Notas</label>
          <textarea id="pj-description" rows={3} className="field" value={v.description} onChange={set("description")} />
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line/70 pt-4">
        <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={onClose}>Cancelar</button>
        <button type="submit" disabled={busy} className="btn-primary px-4 py-2 text-sm">{busy ? "A guardar…" : row ? "Guardar" : "Criar projeto"}</button>
      </div>
    </form>
  );
}
export function ProjectButton({ row, properties }: { row?: any; properties: any[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={(row ? "btn-ghost" : "btn-primary") + " inline-flex items-center gap-1.5 px-3.5 py-2 text-sm"} onClick={() => setOpen(true)}>
        {row ? <IconEdit width={15} height={15} /> : <IconPlus width={15} height={15} />}
        {row ? "Editar" : "Novo projeto"}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={row ? "Editar projeto" : "Novo projeto"}>
        <ProjectForm row={row} properties={properties} onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}
