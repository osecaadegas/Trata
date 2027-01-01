import { useState, type FormEvent } from "react";
import { useRouter } from "@crm/lib/navigation";
import { api, toast } from "@crm/lib/client";
import { csvText } from "@crm/lib/records.mjs";
import { useCrm } from "@crm/lib/context";
import { KIND, LOCATION, clock, hm, parseDuration, ponto, thisMonth, usePonto } from "@crm/lib/ponto";
import { Badge, EmptyState, PageHeader, SectionCard, StatCard } from "@crm/components/ui";
import { Modal } from "@crm/components/forms";
import { IconClock, IconDownload, IconPin, IconTeam } from "@crm/components/icons";

const dayLabel = (day: string) => new Date(day + "T12:00:00Z").toLocaleDateString("pt-PT", { weekday: "short", day: "2-digit", month: "short", timeZone: "UTC" });

function download(name: string, rows: Record<string, unknown>[]) {
  const url = URL.createObjectURL(new Blob([csvText(rows)], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PontoPage({ core }: { core: any; params?: any; searchParams?: any }) {
  const { access } = useCrm();
  const router = useRouter();
  const [month, setMonth] = useState(thisMonth());
  const [open, setOpen] = useState<any>(null);
  const { data: team, error } = usePonto("team", { p_month: month + "-01" });
  const workers: any[] = team?.workers || [];
  const pending = workers.filter((w) => w.status === "pendente");
  const listed = workers.filter((w) => w.status === "ativo" || (w.status === "inativo" && w.worked + w.adjusted !== 0));
  const working = workers.filter((w) => w.status === "ativo" && w.now.state !== "fora");
  const alerts = listed.reduce((s, w) => s + w.missing + w.outside, 0);
  const setting = core.settings?.find((s: any) => s.key === "pica_ponto");
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast(ok); router.refresh(); } catch (e) { toast((e as Error).message, "err"); }
  };
  const mode = !setting?.value.gps ? "off" : setting.value.guardar_coordenadas ? "save" : "check";
  const setMode = (next: string) => {
    if (next === mode || !window.confirm(next === "off" ? "Desligar a localização? Os trabalhadores passam a poder picar de qualquer lado." : "Mudar a localização? Cada trabalhador volta a ver o aviso antes de picar.")) return;
    act(() => api("settings", { method: "PATCH", id: setting.id, body: { value: { ...setting.value, gps: next !== "off", guardar_coordenadas: next === "save" } } }), "Localização alterada.");
  };
  return (
    <div className="space-y-5">
      <PageHeader
        title="Pica Ponto"
        subtitle="Quem está a trabalhar, as horas do mês e os acertos."
        icon={<IconClock />}
        actions={<>
          <input aria-label="Mês" type="month" className="field !w-auto" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          <button type="button" className="btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-sm" disabled={!listed.length}
            onClick={() => download(`horas-${month}.csv`, listed.map((w) => ({ Trabalhador: w.name, Empresa: w.company || "", "Horas marcadas": hm(w.worked), Acertos: hm(w.adjusted), Total: hm(w.worked + w.adjusted), "Total em horas": ((w.worked + w.adjusted) / 60).toFixed(2).replace(".", ","), "Saídas em falta": w.missing })))}>
            <IconDownload width={15} height={15} /> Exportar
          </button>
        </>}
      />
      {error && <p role="alert" className="card p-4 text-sm text-red-200">{error}</p>}
      {pending.length > 0 && (
        <SectionCard title="À espera da sua aprovação" subtitle="Confirme que conhece a pessoa antes de aprovar.">
          <ul className="divide-y divide-line/60">{pending.map((w) => <Pending key={w.id} worker={w} act={act} />)}</ul>
        </SectionCard>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="A trabalhar agora" value={String(working.length)} hint={working.filter((w) => w.now.state === "pausa").length + " em pausa"} icon={<IconTeam />} />
        <StatCard label="Horas do mês" value={hm(listed.reduce((s, w) => s + w.worked + w.adjusted, 0))} icon={<IconClock />} color="#14b8a6" />
        <StatCard label="Por conferir" value={String(alerts)} hint="Saídas em falta ou fora da obra" icon={<IconPin />} color={alerts ? "#f59e0b" : "#7cfa27"} />
        <StatCard label="Trabalhadores ativos" value={String(workers.filter((w) => w.status === "ativo").length)} icon={<IconTeam />} color="#3b82f6" />
      </div>
      <SectionCard title="Horas por trabalhador" subtitle="Carregue num nome para ver os dias e acertar horas." bodyClass="!p-0">
        {listed.length === 0 ? (
          <div className="p-5"><EmptyState icon={<IconTeam />} title={team ? "Ainda não há trabalhadores" : "A carregar…"} hint={team ? "O trabalhador abre /pica-ponto no telemóvel, entra com a conta Google e pede acesso. O pedido aparece aqui." : undefined} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wide text-t4">{["Trabalhador", "Agora", "Marcadas", "Acertos", "Total", "Por conferir"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {listed.map((w) => (
                  <tr key={w.id} className="table-row border-t border-line/60 text-t2">
                    <td className="px-5 py-3"><button type="button" className="text-left font-semibold text-accent" onClick={() => setOpen(w)}>{w.name}</button><p className="text-xs text-t4">{w.company || "Empresa por indicar"}</p></td>
                    <td className="px-5 py-3">{w.status !== "ativo" ? "Desligado" : w.now.state === "fora" ? <span className="text-t4">Fora de serviço</span> : <><b className="text-t1">{w.now.state === "pausa" ? "Em pausa" : "A trabalhar"}</b><p className="text-xs text-t4">{w.now.project} · desde as {clock(w.now.last_at)}</p></>}</td>
                    <td className="px-5 py-3">{hm(w.worked)}</td>
                    <td className="px-5 py-3">{w.adjusted ? (w.adjusted > 0 ? "+" : "") + hm(w.adjusted) : "—"}</td>
                    <td className="px-5 py-3 font-bold text-t1">{hm(w.worked + w.adjusted)}</td>
                    <td className="px-5 py-3"><div className="flex flex-wrap gap-1">
                      {w.missing > 0 && <Badge size="sm" cls="bg-danger/15 text-[#fca5a5]" label={`${w.missing} sem saída`} />}
                      {w.outside > 0 && <Badge size="sm" cls="bg-danger/15 text-[#fca5a5]" label={`${w.outside} fora da obra`} />}
                      {w.no_location > 0 && <Badge size="sm" cls="bg-warn/15 text-[#fcd34d]" label={`${w.no_location} por confirmar`} />}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
      {access.admin && setting && (
        <SectionCard title="Localização nas picagens" subtitle="Sair e fazer pausa funciona sempre. Sem sinal de GPS, a picagem fica por confirmar.">
          <div className="space-y-2">
            {[
              ["off", "Só escolher a obra", "Não usa o GPS nem bloqueia ninguém."],
              ["check", "Confirmar a obra sem guardar o local", "Longe da obra não dá para entrar. O ponto exato não sai do telemóvel."],
              ["save", "Confirmar a obra e guardar as coordenadas", `Longe da obra não dá para entrar. As coordenadas são apagadas ao fim de ${setting.value.guardar_coordenadas_dias || 30} dias.`],
            ].map(([value, label, hint]) => (
              <label key={value} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 text-sm hover:bg-white/5">
                <input type="radio" name="localizacao" className="mt-0.5 size-4 accent-[#7cfa27]" checked={mode === value} onChange={() => setMode(value)} />
                <span><b className="text-t1">{label}</b><br /><span className="text-t3">{hint}</span></span>
              </label>
            ))}
          </div>
        </SectionCard>
      )}
      {open && <WorkerMonth worker={open} month={month} projects={core.projects || []} act={act} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Pending({ worker, act }: { worker: any; act: any }) {
  const [name, setName] = useState(worker.name);
  const [company, setCompany] = useState("");
  const set = (status: string, ok: string) => act(() => ponto("set_worker", { p_worker: worker.id, p_status: status, p_name: name, p_company: company }), ok);
  return (
    <li className="grid items-end gap-3 py-3 sm:grid-cols-[1fr_1fr_auto]">
      <div><label className="label" htmlFor={"n" + worker.id}>Nome</label><input id={"n" + worker.id} className="field" value={name} onChange={(e) => setName(e.target.value)} /><p className="mt-1 text-xs text-t4">{worker.email}</p></div>
      <div className="sm:mb-5"><label className="label" htmlFor={"c" + worker.id}>Empresa que o emprega</label><input id={"c" + worker.id} className="field" value={company} onChange={(e) => setCompany(e.target.value)} /></div>
      <div className="flex gap-2 sm:mb-5"><button type="button" className="btn-primary px-4 py-2 text-sm" onClick={() => set("ativo", "Trabalhador aprovado.")}>Aprovar</button><button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => set("inativo", "Pedido recusado.")}>Recusar</button></div>
    </li>
  );
}

export function WorkerMonth({ worker, month, projects, act, onClose, initial = null }: any) {
  const { data, error, reload } = usePonto("worker_month", { p_worker: worker.id, p_month: month + "-01" }, initial);
  const [adjust, setAdjust] = useState<string | null>(null);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" });
  const run = async (fn: () => Promise<unknown>, ok: string) => { await act(fn, ok); reload(); };
  return (
    <Modal open wide onClose={onClose} title={worker.name} subtitle={data ? `${hm(data.total)} no mês: ${hm(data.worked)} marcadas e ${data.adjusted > 0 ? "+" : ""}${hm(data.adjusted)} de acertos` : undefined}>
      {error && <p role="alert" className="mb-3 text-sm text-red-200">{error}</p>}
      <div className="mb-4 flex flex-wrap justify-between gap-2">
        <button type="button" className="btn-primary px-3.5 py-2 text-sm" onClick={() => setAdjust(month === thisMonth() ? today : month + "-01")}>Acertar horas</button>
        <button type="button" className="btn-ghost px-3 py-2 text-xs" onClick={() => window.confirm(worker.status === "ativo" ? "Desligar este trabalhador? Deixa de poder picar o ponto. As horas ficam guardadas." : "Voltar a ligar este trabalhador?") && run(async () => { await ponto("set_worker", { p_worker: worker.id, p_status: worker.status === "ativo" ? "inativo" : "ativo" }); onClose(); }, "Guardado.")}>{worker.status === "ativo" ? "Desligar trabalhador" : "Ligar trabalhador"}</button>
      </div>
      <Signature worker={worker.id} />
      {adjust && <AdjustForm key={adjust} worker={worker} day={adjust} max={today} projects={projects} onCancel={() => setAdjust(null)} onSave={(args: any) => run(async () => { await ponto("adjust", args); setAdjust(null); }, "Horas acertadas. O trabalhador vê este acerto.")} />}
      {!data && !error && <p className="text-sm text-t3">A carregar…</p>}
      {data?.days.length === 0 && <p className="text-sm text-t3">Sem horas neste mês.</p>}
      <div className="space-y-3">
        {data?.days.map((d: any) => (
          <section key={d.day} className="rounded-xl border border-line p-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-t1">{dayLabel(d.day)}</h4>
              <div className="flex items-center gap-3"><b className="text-t1">{hm(d.total)}</b><button type="button" className="text-xs text-accent" onClick={() => setAdjust(d.day)}>Acertar</button></div>
            </div>
            {d.missing && <p className="mt-2 text-xs text-[#fca5a5]">Falta a saída. As horas desde a última entrada não contam até as acertar.</p>}
            <ul className="mt-2 space-y-1.5 text-sm text-t2">
              {d.punches.map((p: any) => (
                <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <time className="font-semibold text-t1">{clock(p.at)}</time><span>{KIND[p.kind]}</span><span className="text-t4">{p.project}</span>
                  <Badge size="sm" cls={LOCATION[p.location_status].cls} label={LOCATION[p.location_status].label + (p.distance_m != null && p.location_status !== "na_obra" ? ` (${p.distance_m >= 1000 ? (p.distance_m / 1000).toFixed(1).replace(".", ",") + " km" : p.distance_m + " m"})` : "")} />
                  {p.lat != null && <a className="text-xs text-accent" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${p.lat},${p.lng}`}>{Number(p.lat).toFixed(5)}, {Number(p.lng).toFixed(5)}</a>}
                  {p.offline && <Badge size="sm" label="Sem rede, hora do telemóvel" />}
                </li>
              ))}
              {d.adjustments.map((a: any) => (
                <li key={a.id} className={"flex flex-wrap items-center gap-x-3 " + (a.voided ? "text-t4 line-through" : "")}>
                  <b>Acerto {a.minutes > 0 ? "+" : ""}{hm(a.minutes)}</b><span>{a.reason}</span><span className="text-xs text-t4">{a.by} · {a.project}</span>
                  {!a.voided && <button type="button" className="text-xs text-accent" onClick={() => window.confirm("Anular este acerto?") && run(() => ponto("void_adjustment", { p_id: a.id }), "Acerto anulado.")}>Anular</button>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}

function AdjustForm({ worker, day, max, projects, onSave, onCancel }: any) {
  const options = projects;
  const [v, setV] = useState({ day, sign: "1", time: "", project: options[0]?.id || "", reason: "" });
  const [error, setError] = useState("");
  const set = (k: string) => (e: any) => setV((s) => ({ ...s, [k]: e.target.value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const minutes = parseDuration(v.time);
    if (!minutes) return setError("Escreva as horas assim: 1:30");
    setError("");
    onSave({ p_worker: worker.id, p_project: v.project, p_day: v.day, p_minutes: minutes * Number(v.sign), p_reason: v.reason });
  };
  return (
    <form method="post" onSubmit={submit} className="mb-4 grid gap-3 rounded-xl border border-accent/40 p-4 sm:grid-cols-4">
      <div><label className="label" htmlFor="ad-sign">O que fazer</label><select id="ad-sign" className="field" value={v.sign} onChange={set("sign")}><option value="1">Adicionar</option><option value="-1">Retirar</option></select></div>
      <div><label className="label" htmlFor="ad-time">Horas</label><input id="ad-time" className="field" placeholder="1:30" value={v.time} onChange={set("time")} required /></div>
      <div><label className="label" htmlFor="ad-day">Dia</label><input id="ad-day" type="date" className="field" value={v.day} max={max} onChange={set("day")} required /></div>
      <div><label className="label" htmlFor="ad-project">Obra</label><select id="ad-project" className="field" value={v.project} onChange={set("project")} required>{options.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <div className="sm:col-span-4"><label className="label" htmlFor="ad-reason">Motivo (o trabalhador vê)</label><input id="ad-reason" className="field" value={v.reason} onChange={set("reason")} required minLength={3} placeholder="Ex.: esqueceu-se de marcar a saída às 17:00" /></div>
      {error && <p role="alert" className="text-sm text-red-200 sm:col-span-4">{error}</p>}
      <div className="flex justify-end gap-2 sm:col-span-4"><button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={onCancel}>Cancelar</button><button type="submit" className="btn-primary px-4 py-2 text-sm">Guardar acerto</button></div>
    </form>
  );
}

const stamp = (at: string) => new Date(at).toLocaleString("pt-PT", { dateStyle: "long", timeStyle: "medium", timeZone: "Europe/Lisbon" });

/** Comprovativo das regras assinadas. Imprime-se, ou guarda-se em PDF, a partir de uma janela própria. */
function Signature({ worker }: { worker: string }) {
  const { data, error } = usePonto<any[]>("worker_signatures", { p_worker: worker });
  const [open, setOpen] = useState(false);
  if (error) return <p role="alert" className="mb-3 text-sm text-red-200">{error}</p>;
  if (!data) return null;
  if (!data.length) return <p className="mb-4 text-sm text-[#fcd34d]">Ainda não assinou as regras. A app pede a assinatura quando ele abrir o Pica Ponto.</p>;
  const print = (id: string) => {
    const source = document.getElementById("sig-" + id);
    const win = window.open("", "_blank");
    if (!source || !win) return toast("O navegador bloqueou a janela. Autorize as janelas deste site.", "err");
    win.document.title = "Regras assinadas do Pica Ponto";
    const style = win.document.createElement("style");
    style.textContent = "body{font:15px/1.5 system-ui,sans-serif;color:#111;max-width:720px;margin:32px auto;padding:0 20px}svg{width:360px;height:144px;border-bottom:1px solid #999}small{word-break:break-all;color:#555}";
    win.document.head.append(style);
    win.document.body.append(win.document.importNode(source, true));
    win.focus();
    win.print();
  };
  return (
    <div className="mb-4 text-sm text-t3">
      Regras assinadas em {stamp(data[0].signed_at)}. <button type="button" className="text-accent" onClick={() => setOpen(!open)}>{open ? "Fechar" : "Ver assinatura"}</button>
      {open && data.map((s) => (
        <div key={s.id} className="mt-3 rounded-xl bg-white p-5 text-[#111]">
          <div id={"sig-" + s.id}>
            <h3><b>Regras do Pica Ponto, lidas e assinadas</b></h3>
            <p>{s.name} ({s.email}){s.company ? `, ${s.company}` : ""}</p>
            <ul className="my-3 list-disc space-y-1 pl-5">{s.rules.split("\n").map((r: string) => <li key={r}>{r.replaceAll("**", "")}</li>)}</ul>
            <svg viewBox="0 0 600 240" width="360" height="144" role="img" aria-label="Assinatura"><path d={s.signature} fill="none" stroke="#111" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <p>Assinado com o dedo no ecrã em {stamp(s.signed_at)} (hora de Portugal), com sessão iniciada na conta Google {s.email}.</p>
            <small>Código do texto assinado (SHA-256): {s.rules_version}</small>
          </div>
          <button type="button" className="mt-3 rounded-lg bg-[#111] px-3 py-2 text-xs text-white" onClick={() => print(s.id)}>Imprimir ou guardar em PDF</button>
        </div>
      ))}
    </div>
  );
}
