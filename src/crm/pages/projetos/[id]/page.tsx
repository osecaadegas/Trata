import { useState } from "react";
import Link from "@crm/lib/link";
import { useRouter } from "@crm/lib/navigation";
import { api, toast } from "@crm/lib/client";
import { eur, fmtDate } from "@crm/lib/utils";
import { PROJECT_STATUS, hm, ponto, thisMonth, usePonto } from "@crm/lib/ponto";
import { Badge, KeyValue, PageHeader, SectionCard } from "@crm/components/ui";
import { ProjectButton } from "@crm/components/project-form";
import { IconTarget, IconTrash } from "@crm/components/icons";

export default function ProjectPage({ core, params }: { core: any; params: any; searchParams?: any }) {
  const router = useRouter();
  const project = (core.projects || []).find((p: any) => p.id === params.id);
  const [month, setMonth] = useState(thisMonth());
  const [busy, setBusy] = useState("");
  const { data: team, error } = usePonto("team", { p_month: month + "-01" });
  if (!project) return <p className="card p-8 text-t2">Este projeto não existe. <Link href="/crm/projetos" className="text-accent">Ver projetos</Link></p>;
  const property = project.propertyId && core.propertyById?.get(project.propertyId);
  const workers = (team?.workers || []).filter((w: any) => w.status === "ativo");
  const rows = (team?.projects || []).filter((x: any) => x.project_id === project.id);
  const total = rows.reduce((s: number, x: any) => s + x.minutes, 0);
  const assign = async (worker: string, on: boolean) => {
    setBusy(worker);
    try {
      await ponto("assign", { p_project: project.id, p_worker: worker, p_on: on });
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy("");
    }
  };
  const remove = async () => {
    if (!window.confirm("Eliminar este projeto?")) return;
    try {
      await api("projects", { method: "DELETE", id: project.id });
      router.push("/crm/projetos");
    } catch {
      toast("Este projeto já tem horas registadas e não pode ser eliminado. Mude o estado para Concluído.", "err");
    }
  };
  return (
    <div className="space-y-5">
      <Link href="/crm/projetos" className="text-sm text-accent">← Projetos</Link>
      <PageHeader
        title={project.name}
        subtitle={project.address || undefined}
        icon={<IconTarget />}
        actions={<>
          <Badge {...PROJECT_STATUS[project.status]} />
          <ProjectButton key={String(project.updatedAt)} row={project} properties={core.properties} />
          <button type="button" aria-label="Eliminar projeto" className="btn-ghost px-3 py-2" onClick={remove}><IconTrash width={15} height={15} /></button>
        </>}
      />
      {error && <p role="alert" className="card p-4 text-sm text-red-200">{error}</p>}
      <SectionCard title="Dados do projeto">
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KeyValue label="Cliente">{project.clientName}</KeyValue>
          <KeyValue label="Imóvel">{property ? <Link href={"/crm/imoveis/" + property.id} className="text-accent">{property.reference}</Link> : null}</KeyValue>
          <KeyValue label="Início">{fmtDate(project.startDate)}</KeyValue>
          <KeyValue label="Fim previsto">{fmtDate(project.endDate)}</KeyValue>
          <KeyValue label="Orçamento sem IVA">{project.budget != null ? eur(project.budget) : null}</KeyValue>
          <KeyValue label="Ponto no mapa">{project.latitude != null ? <a className="text-accent" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${Number(project.latitude)},${Number(project.longitude)}`}>Ver no mapa</a> : "Falta indicar"}</KeyValue>
          <KeyValue label="Distância aceite">{project.radiusM} m</KeyValue>
        </dl>
        {project.description && <p className="mt-4 whitespace-pre-wrap text-sm text-t2">{project.description}</p>}
      </SectionCard>
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title="Quem trabalha nesta obra" subtitle="Só estes trabalhadores podem picar aqui o ponto.">
          {workers.length === 0 ? (
            <p className="text-sm text-t3">Ainda não há trabalhadores ativos. <Link href="/crm/ponto" className="text-accent">Ver pedidos de acesso</Link></p>
          ) : (
            <ul className="space-y-1">
              {workers.map((w: any) => (
                <li key={w.id}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm text-t2 hover:bg-white/5">
                    <input type="checkbox" className="size-5 accent-[#7cfa27]" disabled={busy === w.id} checked={w.project_ids.includes(project.id)} onChange={(e) => assign(w.id, e.target.checked)} />
                    <span className="flex-1">{w.name}</span>
                    {w.company && <span className="text-xs text-t4">{w.company}</span>}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="Horas nesta obra" action={<input aria-label="Mês" type="month" className="field !w-auto !py-1 text-xs" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />}>
          <p className="text-3xl font-bold text-t1">{hm(total)}</p>
          <ul className="mt-3 divide-y divide-line/60 text-sm">
            {rows.map((x: any) => (
              <li key={x.worker_id} className="flex justify-between py-2 text-t2">
                <span>{team.workers.find((w: any) => w.id === x.worker_id)?.name}</span><b>{hm(x.minutes)}</b>
              </li>
            ))}
            {rows.length === 0 && <li className="py-2 text-t3">Sem horas neste mês.</li>}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
