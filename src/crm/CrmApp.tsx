import React, { Component, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import LoginModal from "../components/LoginModal";
import { loadCore, accessCrm } from "./lib/store";
import { CrmContext } from "./lib/context";
import { CrmShell } from "./components/shell";
import { dashboard } from "./lib/data";
import { navigate } from "./lib/navigation";
import "./crm.css";
const pages = import.meta.glob("./pages/**/page.tsx");
class PageError extends Component<any, any> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? (
      <div role="alert" className="card p-8 text-t1">
        <h1 className="text-xl font-bold">
          Não foi possível abrir esta página
        </h1>
        <p className="my-3">{this.state.error.message}</p>
        <a href="/crm" className="text-accent">
          Voltar ao CRM
        </a>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function CrmApp() {
  const { user, loading, logout } = useAuth();
  const [login, setLogin] = useState(false),
    [core, setCore] = useState<any>(null),
    [access, setAccess] = useState<any>({ allowed: false, admin: false }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(true),
    [version, setVersion] = useState(0),
    [route, setRoute] = useState(() => location.pathname + location.search),
    [Page, setPage] = useState<any>(null);
  useEffect(() => {
    const h = () => setRoute(location.pathname + location.search);
    const refresh = () => setVersion((v) => v + 1);
    window.addEventListener("popstate", h);
    window.addEventListener("crm-refresh", refresh);
    window.addEventListener("focus", refresh);
    const interval = setInterval(refresh, 60000);
    return () => {
      window.removeEventListener("popstate", h);
      window.removeEventListener("crm-refresh", refresh);
      window.removeEventListener("focus", refresh);
      clearInterval(interval);
    };
  }, []);
  useEffect(() => {
    let active = true;
    setCore(null);
    setAccess({ allowed: false, admin: false });
    setError("");
    if (!user) {
      setBusy(false);
      return;
    }
    setBusy(true);
    (async () => {
      try {
        const next = await accessCrm();
        if (!active) return;
        setAccess(next);
        if (next.allowed) {
          const data = await loadCore(next.obras);
          if (active) setCore(data);
        }
      } catch (e) {
        if (active) setError((e as Error).message);
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);
  useEffect(() => {
    let active = true;
    if (!user || !access.allowed) return;
    loadCore(access.obras)
      .then((data) => {
        if (active) {
          setCore(data);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [version]);
  const url = new URL(route, location.origin),
    parts = url.pathname.replace(/\/$/, "").split("/").filter(Boolean),
    section = parts[1] || "",
    id = parts[2];
  const pagePath =
    "./pages/" +
    (section ? section + "/" : "") +
    (id ? "[id]/" : "") +
    "page.tsx";
  useEffect(() => {
    let active = true;
    setPage(null);
    const loader = pages[pagePath];
    if (loader)
      loader()
        .then((m: any) => {
          if (active) setPage(() => m.default);
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    return () => {
      active = false;
    };
  }, [pagePath]);
  useEffect(() => {
    const old = document.querySelector('meta[name="robots"]');
    const previous = old?.getAttribute("content");
    const meta =
      old || Object.assign(document.createElement("meta"), { name: "robots" });
    meta.setAttribute("content", "noindex,nofollow");
    if (!old) document.head.appendChild(meta);
    const title = document.title;
    document.title = "CRM | Trata Imobiliária";
    return () => {
      document.title = title;
      if (old) meta.setAttribute("content", previous || "");
      else meta.remove();
    };
  }, []);
  const panel = (message: string) => (
    <div className="crm-workspace grid min-h-screen place-items-center p-5">
      <div className="card w-full max-w-lg p-8 text-center">
        <img src="/trata.png" alt="Trata" className="mx-auto mb-5 h-14" />
        <h1 className="text-2xl font-bold text-t1">CRM Trata</h1>
        <p className="my-5 text-t3" role="status">
          {message}
        </p>
        {!user && !loading && (
          <button
            className="btn-primary px-5 py-3"
            onClick={() => setLogin(true)}
          >
            Entrar na minha conta
          </button>
        )}
        {error && user && (
          <button
            className="btn-primary px-5 py-3"
            onClick={() => location.reload()}
          >
            Tentar novamente
          </button>
        )}
        <a className="mt-5 block text-accent" href="/">
          Voltar ao website
        </a>
      </div>
      <LoginModal isOpen={login} onClose={() => setLogin(false)} />
    </div>
  );
  if (loading || busy) return panel("A verificar o acesso…");
  if (!user)
    return panel("Entre com a sua conta de colaborador para aceder ao CRM.");
  if (!access.allowed)
    return panel(
      error ||
        "O CRM está reservado à equipa Trata. Peça a um administrador que atribua a função de vendedor à sua conta.",
    );
  if (!core) return panel(error || "A carregar dados…");
  const stats = dashboard(core),
    restricted =
      (["equipa", "configuracoes"].includes(section) && !access.admin) ||
      (["projetos", "ponto"].includes(section) && !access.obras);
  return (
    <CrmContext.Provider value={{ core, access, logout }}>
      <div
        className="crm-workspace"
        onSubmitCapture={(e) => {
          const form = e.target as HTMLFormElement;
          if (form.method === "get") {
            e.preventDefault();
            const next = new URL(form.action || location.href);
            next.search = new URLSearchParams(
              new FormData(form) as any,
            ).toString();
            navigate(next.pathname + next.search);
          }
        }}
      >
        <CrmShell
          userName={user.name}
          unread={stats.unreadNotifications}
          counts={{
            leads: core.contacts.length,
            properties: stats.propertiesActive,
            deals: stats.pipeline.count,
            tasks: stats.openTasks,
            visits: stats.visitsUpcoming,
            valuations: stats.pendingValuations,
          }}
        >
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-danger/50 p-4 text-red-200"
            >
              {error}
            </div>
          )}
          <PageError key={route}>
            {restricted ? (
              <p className="card p-8 text-t2">
                Não tem permissão para abrir esta área. Fale com um administrador.
              </p>
            ) : !pages[pagePath] ? (
              <p className="card p-8 text-t2">
                Página não encontrada. <a href="/crm">Voltar ao CRM</a>
              </p>
            ) : Page ? (
              <Page
                key={route}
                core={core}
                params={{ id }}
                searchParams={Object.fromEntries(url.searchParams)}
              />
            ) : (
              <p className="p-8 text-t3">A carregar página…</p>
            )}
          </PageError>
        </CrmShell>
      </div>
    </CrmContext.Provider>
  );
}
