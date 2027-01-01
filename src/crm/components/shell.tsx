import { useCrm } from "../lib/context";
import { listEntity } from "../lib/store";
("use client");

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "@crm/lib/link";
import { usePathname } from "@crm/lib/navigation";
import { cn, eur } from "@crm/lib/utils";
import { api, toast } from "@crm/lib/client";
import {
  IconBell,
  IconCalendar,
  IconChart,
  IconCheck,
  IconClock,
  IconDashboard,
  IconDoc,
  IconGear,
  IconGlobe,
  IconHome,
  IconLogo,
  IconMail,
  IconMegaphone,
  IconMenu,
  IconPhone,
  IconPin,
  IconPipeline,
  IconPlus,
  IconSearch,
  IconStar,
  IconTarget,
  IconTeam,
  IconUsers,
  IconX,
} from "./icons";

type NavItem = { href: string; label: string; icon: ReactNode; badge?: number };
type NavGroup = { title: string; items: NavItem[] };

export function CrmShell({
  children,
  unread = 0,
  userName = "Equipa TRATA",
  counts,
}: {
  children: ReactNode;
  unread?: number;
  userName?: string;
  counts?: {
    leads?: number;
    properties?: number;
    deals?: number;
    tasks?: number;
    visits?: number;
    valuations?: number;
  };
}) {
  const pathname = usePathname();
  const { core, access, logout } = useCrm();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [unreadCount, setUnreadCount] = useState(unread);
  const [toasts, setToasts] = useState<
    { id: number; message: string; kind: string }[]
  >([]);

  useEffect(() => {
    setMobileOpen(false);
    setBellOpen(false);
  }, [pathname]);

  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent).detail as { message: string; kind: string };
      const id = Date.now() + Math.random();
      setToasts((s) => [...s, { id, ...d }]);
      window.setTimeout(
        () => setToasts((s) => s.filter((x) => x.id !== id)),
        3600,
      );
    };
    window.addEventListener("crm-toast", h);
    return () => window.removeEventListener("crm-toast", h);
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((s) => !s);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const groups: NavGroup[] = [
    {
      title: "Painel",
      items: [
        { href: "/crm", label: "Dashboard", icon: <IconDashboard /> },
        {
          href: "/crm/pipeline",
          label: "Pipeline",
          icon: <IconPipeline />,
          badge: counts?.deals,
        },
        { href: "/crm/relatorios", label: "Relatórios", icon: <IconChart /> },
      ],
    },
    {
      title: "Comercial",
      items: [
        {
          href: "/crm/leads",
          label: "Leads & Clientes",
          icon: <IconUsers />,
          badge: counts?.leads,
        },
        {
          href: "/crm/imoveis",
          label: "Imóveis",
          icon: <IconHome />,
          badge: counts?.properties,
        },
        {
          href: "/crm/visitas",
          label: "Visitas",
          icon: <IconPin />,
          badge: counts?.visits,
        },
        {
          href: "/crm/avaliacoes",
          label: "Avaliações",
          icon: <IconStar />,
          badge: counts?.valuations,
        },
      ],
    },
    {
      title: "Operação diária",
      items: [
        { href: "/crm/agenda", label: "Agenda", icon: <IconCalendar /> },
        {
          href: "/crm/tarefas",
          label: "Tarefas",
          icon: <IconCheck />,
          badge: counts?.tasks,
        },
        {
          href: "/crm/comunicacoes",
          label: "Comunicações",
          icon: <IconMail />,
        },
        { href: "/crm/documentos", label: "Documentos", icon: <IconDoc /> },
      ],
    },
    {
      title: "Obras",
      items: [
        { href: "/crm/projetos", label: "Projetos", icon: <IconTarget /> },
        { href: "/crm/ponto", label: "Pica Ponto", icon: <IconClock /> },
      ],
    },
    {
      title: "Crescimento",
      items: [
        { href: "/crm/campanhas", label: "Marketing", icon: <IconMegaphone /> },
        { href: "/crm/equipa", label: "Equipa", icon: <IconTeam /> },
        { href: "/crm/configuracoes", label: "Definições", icon: <IconGear /> },
      ],
    },
  ];

  const visible = (href: string) =>
    ["/crm/projetos", "/crm/ponto"].includes(href)
      ? access.obras
      : access.admin || !["/crm/equipa", "/crm/configuracoes"].includes(href);

  const loadNotes = useCallback(async () => {
    try {
      const rows = await listEntity("notifications");
      setNotes(rows.slice(0, 14) as Note[]);
    } catch {
      /* silencioso */
    }
  }, []);

  useEffect(() => setUnreadCount(unread), [unread]);
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      {/* ------------------------------------------------------- sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-line/70 bg-base/95 backdrop-blur transition-transform lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-3 border-b border-line/70 px-5 py-4">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[#6de01f] to-[#448a14] text-[#06210a] shadow-[0_4px_14px_rgba(87,179,24,.35)]">
            <IconLogo width={22} height={22} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-extrabold tracking-tight text-t1">
              TRATA
              <span className="ml-1.5 rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold text-accent">
                CRM
              </span>
            </p>
            <p className="truncate text-[10.5px] text-t4">
              Imobiliária · AMI 20736
            </p>
          </div>
          <button
            className="ml-auto rounded-lg border border-line p-1.5 text-t4 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Fechar menu"
          >
            <IconX width={15} height={15} />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {groups.filter((g) => g.items.some((it) => visible(it.href))).map((g) => (
            <div key={g.title}>
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-t5">
                {g.title}
              </p>
              <ul className="space-y-0.5">
                {g.items
                  .filter((it) => visible(it.href))
                  .map((it) => {
                    const active =
                      it.href === "/crm"
                        ? pathname === "/crm"
                        : pathname.startsWith(it.href);
                    return (
                      <li key={it.href}>
                        <Link
                          href={it.href}
                          className={cn(
                            "group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition",
                            active
                              ? "bg-accent/12 text-accent shadow-[inset_0_0_0_1px_rgba(124,250,39,.22)]"
                              : "text-t3 hover:bg-white/[0.04] hover:text-t1",
                          )}
                        >
                          <span
                            className={cn(
                              "shrink-0",
                              active
                                ? "text-accent"
                                : "text-t4 group-hover:text-t2",
                            )}
                          >
                            {it.icon}
                          </span>
                          <span className="flex-1 truncate">{it.label}</span>
                          {it.badge ? (
                            <span
                              className={cn(
                                "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                                active
                                  ? "bg-accent/20 text-accent"
                                  : "bg-white/5 text-t4",
                              )}
                            >
                              {it.badge}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-line/70 p-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-[13px] font-medium text-t2 transition hover:border-accent/40 hover:text-accent"
          >
            <IconGlobe width={17} height={17} />
            Ver website público
          </Link>
          <button
            type="button"
            onClick={logout}
            className="mt-2 w-full rounded-xl border border-line px-3 py-2 text-sm text-t3"
          >
            Terminar sessão
          </button>
          <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-white/[0.03] px-3 py-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-accent/15 text-xs font-bold text-accent">
              {userName
                .split(" ")
                .slice(0, 2)
                .map((p) => p[0])
                .join("")}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-t1">
                {userName}
              </p>
              <p className="truncate text-[10.5px] text-t4">{access.obras && !access.admin ? "Administração" : "Equipa comercial"}</p>
            </div>
          </div>
        </div>
      </aside>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      {/* ---------------------------------------------------------- main */}
      <div className="min-w-0 lg:col-start-2">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line/70 bg-main/85 px-3 py-3 backdrop-blur-md sm:px-6">
          <button
            className="rounded-lg border border-line p-2 text-t3 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
          >
            <IconMenu width={17} height={17} />
          </button>

          <button
            onClick={() => setSearchOpen(true)}
            className="flex h-9 flex-1 items-center gap-2 rounded-xl border border-line bg-input px-3 text-left text-[13px] text-t4 transition hover:border-accent/35 sm:max-w-md"
          >
            <IconSearch width={16} height={16} />
            Pesquisar leads, imóveis, negócios…
            <kbd className="ml-auto hidden rounded border border-line px-1.5 py-0.5 text-[10px] text-t5 sm:block">
              ⌘K
            </kbd>
          </button>

          <div className="ml-auto flex items-center gap-2">
            <a
              href="tel:+351962418003"
              className="hidden size-9 place-items-center rounded-xl border border-line text-t3 transition hover:border-accent/40 hover:text-accent sm:grid"
              title="Ligar ao escritório"
            >
              <IconPhone width={16} height={16} />
            </a>
            <div className="relative">
              <button
                onClick={() => {
                  setBellOpen((s) => !s);
                  if (!bellOpen) loadNotes();
                }}
                className="relative grid size-9 place-items-center rounded-xl border border-line text-t3 transition hover:border-accent/40 hover:text-accent"
                title="Notificações"
              >
                <IconBell width={17} height={17} />
                {unreadCount > 0 ? (
                  <span className="absolute -top-1 -right-1 grid min-w-[17px] place-items-center rounded-full bg-danger px-1 text-[9.5px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </button>
              {bellOpen ? (
                <NotificationPanel
                  notes={notes}
                  onClose={() => setBellOpen(false)}
                  onReadAll={async () => {
                    await Promise.all(
                      notes
                        .filter((x) => !x.read)
                        .map((x) =>
                          api("notifications", {
                            method: "PATCH",
                            id: x.id,
                            body: { read: true },
                          }),
                        ),
                    );
                    setNotes((s) => s.map((x) => ({ ...x, read: true })));
                    setUnreadCount(0);
                    toast("Notificações marcadas como lidas.");
                  }}
                  onOpen={async (id) => {
                    await api("notifications", {
                      method: "PATCH",
                      id,
                      body: { read: true },
                    });
                    setNotes((s) =>
                      s.map((x) => (x.id === id ? { ...x, read: true } : x)),
                    );
                    setUnreadCount((c) => Math.max(0, c - 1));
                  }}
                />
              ) : null}
            </div>
            <Link
              href="/crm/leads"
              className="btn-primary hidden items-center gap-1.5 px-3 py-2 text-[13px] sm:inline-flex"
            >
              <IconPlus width={15} height={15} /> Novo lead
            </Link>
          </div>
        </header>

        <main className="px-3 py-5 sm:px-6 sm:py-7">{children}</main>

        <footer className="border-t border-line/60 px-6 py-5 text-center text-[11px] text-t5">
          TRATA Imobiliária · CRM interno · Rua 1.º de Janeiro n.º 2, Ferreiros,
          4700-112 Braga · geral.trata@gmail.com · AMI 20736
        </footer>
      </div>

      {searchOpen ? (
        <SearchPalette onClose={() => setSearchOpen(false)} />
      ) : null}

      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "animate-fade-up pointer-events-auto rounded-xl border px-4 py-3 text-[13px] font-medium shadow-lg backdrop-blur",
              t.kind === "err"
                ? "border-danger/40 bg-[#2a1520]/95 text-[#fecaca]"
                : "border-accent/35 bg-[#12240f]/95 text-accent-mist",
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}

type Note = {
  id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
};

function NotificationPanel({
  notes,
  onClose,
  onReadAll,
  onOpen,
}: {
  notes: Note[];
  onClose: () => void;
  onReadAll: () => void;
  onOpen: (id: string) => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div className="card animate-fade-up absolute right-0 z-40 mt-2 w-[min(92vw,380px)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
          <p className="text-sm font-semibold text-t1">Notificações</p>
          <button
            onClick={onReadAll}
            className="text-[11px] font-medium text-accent hover:underline"
          >
            Marcar todas como lidas
          </button>
        </div>
        <ul className="max-h-[380px] divide-y divide-line/50 overflow-y-auto">
          {notes.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-t4">
              Sem notificações novas.
            </li>
          ) : null}
          {notes.map((n) => (
            <li key={n.id}>
              <Link
                href={n.link ?? "#"}
                onClick={() => {
                  if (!n.read) onOpen(n.id);
                  onClose();
                }}
                className={cn(
                  "flex gap-3 px-4 py-3 transition hover:bg-white/[0.03]",
                  !n.read && "bg-accent/[0.04]",
                )}
              >
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    n.read ? "bg-line-strong" : "bg-accent pulse-dot",
                  )}
                />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-t1">
                    {n.title}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11.5px] text-t4">
                    {n.message}
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-wide text-t5">
                    {new Date(n.createdAt).toLocaleString("pt-PT", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

type Hit = {
  id: string;
  title: string;
  sub: string;
  href: string;
  kind: string;
};

function SearchPalette({ onClose }: { onClose: () => void }) {
  const { core } = useCrm();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  useEffect(() => {
    if (q.trim().length < 2) {
      setHits([]);
      return;
    }
    const id = window.setTimeout(async () => {
      setLoading(true);
      try {
        const search = q.trim().toLocaleLowerCase("pt-PT");
        const match = (...v: any[]) =>
          v.some((s) =>
            String(s ?? "")
              .toLocaleLowerCase("pt-PT")
              .includes(search),
          );
        const j = {
          contacts: core.contacts
            .filter((c) => match(c.name, c.email, c.phone))
            .slice(0, 8)
            .map((c) => ({ ...c, location: c.preferredLocation })),
          properties: core.properties
            .filter((p) => match(p.reference, p.title, p.municipality))
            .slice(0, 8),
          deals: core.deals.filter((d) => match(d.title)).slice(0, 8),
        } as {
          contacts: Array<{
            id: string;
            name: string;
            status: string;
            location: string | null;
          }>;
          properties: Array<{
            id: string;
            reference: string;
            title: string;
            price: string;
            municipality: string | null;
          }>;
          deals: Array<{
            id: string;
            title: string;
            stage: string;
            amount: string;
          }>;
        };
        const out: Hit[] = [
          ...j.contacts.map((c) => ({
            id: c.id,
            kind: "Lead",
            title: c.name,
            sub: `${c.status.replace("_", " ")}${c.location ? ` · ${c.location}` : ""}`,
            href: `/crm/leads/${c.id}`,
          })),
          ...j.properties.map((p) => ({
            id: p.id,
            kind: "Imóvel",
            title: `${p.reference} — ${p.title}`,
            sub: `${eur(p.price)}${p.municipality ? ` · ${p.municipality}` : ""}`,
            href: `/crm/imoveis/${p.id}`,
          })),
          ...j.deals.map((d) => ({
            id: d.id,
            kind: "Negócio",
            title: d.title,
            sub: `${d.stage} · ${eur(d.amount)}`,
            href: "/crm/pipeline",
          })),
        ];
        setHits(out.slice(0, 14));
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => window.clearTimeout(id);
  }, [q, core]);

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/70 p-4 backdrop-blur-sm sm:p-10">
      <div className="card animate-fade-up w-full max-w-xl overflow-hidden glow-ring">
        <div className="flex items-center gap-2 border-b border-line/70 px-4 py-3">
          <IconSearch width={17} height={17} className="text-t4" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Pesquisar em todo o CRM…"
            className="flex-1 bg-transparent text-sm text-t1 outline-none placeholder:text-t5"
          />
          <button
            onClick={onClose}
            className="rounded-md border border-line px-1.5 py-0.5 text-[10px] text-t4"
          >
            ESC
          </button>
        </div>
        <div className="max-h-[52vh] overflow-y-auto">
          {loading ? (
            <p className="px-4 py-6 text-center text-xs text-t4">
              A pesquisar…
            </p>
          ) : null}
          {!loading && q.length < 2 ? (
            <p className="px-4 py-6 text-center text-xs text-t4">
              Escreva pelo menos 2 caracteres.
            </p>
          ) : null}
          {!loading && q.length >= 2 && hits.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-t4">
              Sem resultados para «{q}».
            </p>
          ) : null}
          <ul className="divide-y divide-line/50">
            {hits.map((h) => (
              <li key={`${h.kind}-${h.id}`}>
                <Link
                  href={h.href}
                  onClick={onClose}
                  className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-accent/[0.06]"
                >
                  <span className="w-16 shrink-0 rounded-md bg-white/5 px-1.5 py-0.5 text-center text-[10px] font-semibold text-t3">
                    {h.kind}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-t1">
                      {h.title}
                    </span>
                    <span className="block truncate text-[11px] text-t4">
                      {h.sub}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
