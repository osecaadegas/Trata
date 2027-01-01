import { useState } from "react";
import Link from "@crm/lib/link";
import { PROJECT_STATUS, hm, thisMonth, usePonto } from "@crm/lib/ponto";
import { Badge, Card, EmptyState, PageHeader } from "@crm/components/ui";
import { ProjectButton } from "@crm/components/project-form";
import { IconPin, IconTarget } from "@crm/components/icons";

export default function ProjectsPage({ core }: { core: any; params?: any; searchParams?: any }) {
  const projects: any[] = core.projects || [];
  const [all, setAll] = useState(false);
  const { data: team } = usePonto("team", { p_month: thisMonth() + "-01" });
  const shown = projects.filter((p) => all || p.status !== "concluido");
  const minutes = (id: string) => (team?.projects || []).filter((x: any) => x.project_id === id).reduce((s: number, x: any) => s + x.minutes, 0);
  const people = (id: string) => (team?.workers || []).filter((w: any) => w.status === "ativo" && w.project_ids.includes(id));
  return (
    <div className="space-y-5">
      <PageHeader
        title="Projetos"
        subtitle="Cada obra, com a morada, os trabalhadores e as horas feitas."
        icon={<IconTarget />}
        actions={<ProjectButton properties={core.properties} />}
      />
      {projects.some((p) => p.status === "concluido") && (
        <label className="flex items-center gap-2 text-sm text-t3">
          <input type="checkbox" className="size-4 accent-[#7cfa27]" checked={all} onChange={(e) => setAll(e.target.checked)} />
          Mostrar também os concluídos
        </label>
      )}
      {shown.length === 0 ? (
        <EmptyState icon={<IconTarget />} title="Ainda não há projetos" hint="Crie a primeira obra e escolha quem trabalha nela. Só depois os trabalhadores podem picar o ponto." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <Link key={p.id} href={"/crm/projetos/" + p.id}>
              <Card hover className="h-full p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-t1">{p.name}</h2>
                  <Badge {...PROJECT_STATUS[p.status]} />
                </div>
                <p className="mt-1 text-sm text-t3">{p.address || "Sem morada"}</p>
                {p.latitude == null && <p className="mt-2 flex items-center gap-1 text-xs text-[#fcd34d]"><IconPin width={14} height={14} /> Falta o ponto no mapa</p>}
                <div className="mt-4 flex justify-between border-t border-line/70 pt-3 text-sm text-t3">
                  <span>{people(p.id).length === 1 ? "1 trabalhador" : `${people(p.id).length} trabalhadores`}</span>
                  <span><b className="text-t1">{hm(minutes(p.id))}</b> este mês</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
