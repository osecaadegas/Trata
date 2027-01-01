import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { applyQueue, clock, createPunchStore, hm, inkEnough, inkPath, locateOnce, whereIs } from './punches';

const LAST_USER = 'pica-ponto:utilizador';
const KIND = { entrada: 'Entrada', pausa: 'Pausa', retoma: 'Voltou da pausa', saida: 'Saída' };
const DONE = { entrada: 'Entrada marcada', pausa: 'Pausa marcada', retoma: 'De volta ao trabalho', saida: 'Saída marcada' };
const WHERE = { na_obra: 'Na obra', fora: 'Longe da obra', impreciso: 'Localização pouco exata', sem_localizacao: 'Sem localização', obra_sem_morada: '', desligada: '' };
// Com rede fraca não se espera para sempre: ao fim de 12 segundos a picagem fica no telemóvel.
const rpc = async (name, args) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try { return await supabase.rpc(name, args).abortSignal(controller.signal); } finally { clearTimeout(timer); }
};

const far = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${m} m`);

const Svg = ({ children }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
const ICON = {
  entrada: <Svg><path d="M10 17l5-5-5-5M15 12H3M14 3h6v18h-6" /></Svg>,
  pausa: <Svg><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 5h-2M8 2v3M12 2v3" /></Svg>,
  retoma: <Svg><path d="M6 4l14 8-14 8z" fill="currentColor" /></Svg>,
  saida: <Svg><path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6" /></Svg>,
  ok: <Svg><path d="M4 12.5l5.5 5.5L20 6.5" /></Svg>,
};

function Message({ title, children }) {
  return <main className="pp-page pp-center"><img src="/pica-ponto-192.png" alt="" className="pp-logo" /><h1>{title}</h1>{children}</main>;
}

export default function PontoApp() {
  const [userId, setUserId] = useState(undefined);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    let active = true;
    const apply = (session) => {
      if (!active) return;
      if (session?.user) {
        localStorage.setItem(LAST_USER, session.user.id);
        setUserName(session.user.user_metadata?.full_name || '');
        setUserId(session.user.id);
      } else if (!navigator.onLine && localStorage.getItem(LAST_USER)) setUserId(localStorage.getItem(LAST_USER));
      else setUserId(null);
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session)).catch(() => apply(null));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' && navigator.onLine) { localStorage.removeItem(LAST_USER); setUserId(null); }
      else if (session) apply(session);
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  if (userId === undefined) return <Message title="A abrir…" />;
  if (!userId) return <Login />;
  return <Worker key={userId} userId={userId} userName={userName} />;
}

function Login() {
  const [error, setError] = useState('');
  const login = async () => {
    // O Google devolve sempre à página inicial; esta nota traz a pessoa de volta ao Pica Ponto.
    localStorage.setItem('pica-ponto:login', String(Date.now()));
    const { error: e } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } } });
    if (e) setError('Não foi possível entrar. Tente outra vez.');
  };
  return (
    <Message title="Pica Ponto">
      <p>Entre com a sua conta Google. Só precisa de o fazer uma vez.</p>
      <button className="pp-big pp-green" onClick={login}><span>Entrar com Google</span></button>
      {error && <p role="alert" className="pp-error">{error}</p>}
    </Message>
  );
}

function Worker({ userId, userName }) {
  const store = useMemo(() => createPunchStore({ userId, rpc }), [userId]);
  const [state, setState] = useState(() => store.cached());
  const [queue, setQueue] = useState(() => store.queue());
  const [online, setOnline] = useState(navigator.onLine);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(null);
  const [done, setDone] = useState(null);
  const [error, setError] = useState('');
  const [hours, setHours] = useState(false);
  const [spot, setSpot] = useState({});
  const current = state && (queue.filter((p) => !p.error && p.kind === 'entrada').at(-1)?.project || state.project_id);

  const refresh = useCallback(async () => {
    try { setState(await store.refresh()); setLoadError(false); }
    catch { setLoadError(true); }
    setQueue(store.queue());
  }, [store]);

  useEffect(() => {
    refresh();
    const on = () => { setOnline(true); refresh(); };
    const off = () => setOnline(false);
    const visible = () => document.visibilityState === 'visible' && refresh();
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    document.addEventListener('visibilitychange', visible);
    const timer = setInterval(visible, 60000);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); document.removeEventListener('visibilitychange', visible); clearInterval(timer); };
  }, [refresh]);

  useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(() => setDone(null), 3500);
    return () => clearTimeout(timer);
  }, [done]);

  // Entrar: primeiro vê onde está, depois mostra as obras com a mais próxima em cima.
  const choose = async () => {
    if (busy) return;
    setError(''); setBusy(true);
    const position = state.gps ? await locateOnce() : {};
    setSpot({ ...position, at: Date.now() });
    setBusy(false); setAsk('obra');
  };

  const punch = async (kind, projectId, known) => {
    if (busy) return;
    setAsk(null); setError(''); setBusy(true);
    try {
      const site = state.projects.find((p) => (projectId ? p.id === projectId : p.id === current));
      const found = !state.gps ? {} : known && Date.now() - known.at < 120000 ? known : await locateOnce();
      const { location } = state.gps ? whereIs(found, site) : {};
      if (location === 'fora' && (kind === 'entrada' || kind === 'retoma')) { setAsk({ far: site, kind }); return; }
      // O ponto exato só sai do telemóvel se o escritório tiver escolhido guardá-lo.
      const position = { location, ...(state.guardar && found.lat != null ? { lat: found.lat, lng: found.lng, accuracy: found.accuracy } : {}) };
      const project = projectId;
      const result = await store.punch({ kind, project, position });
      setState(store.cached()); setQueue(store.queue());
      setDone({ kind, ...result });
      navigator.vibrate?.(200);
    } catch (e) {
      setError(e.message);
      await refresh();
    } finally { setBusy(false); }
  };

  if (!state) return <Message title={loadError ? 'Sem ligação' : 'A abrir…'}>{loadError && <><p>Ligue a internet e tente outra vez.</p><button className="pp-big pp-green" onClick={refresh}><span>Tentar outra vez</span></button></>}</Message>;
  if (state.status === 'nao_registado') return <Register userName={userName} onDone={refresh} />;
  if (state.status === 'pendente') return <Message title="Pedido enviado"><p>O escritório ainda tem de aprovar a sua conta. Quando estiver pronta, abra esta página outra vez.</p><button className="pp-big pp-grey" onClick={refresh}><span>Já me aprovaram</span></button></Message>;
  if (state.status !== 'ativo') return <Message title="Conta desligada"><p>Fale com o escritório.</p></Message>;
  if (!state.informed && state.rules) return <Info key={state.rules_version} state={state} onDone={refresh} />;
  if (hours) return <Hours onBack={() => setHours(false)} />;

  const view = applyQueue(state, queue);
  const waiting = queue.filter((p) => !p.error), refused = queue.filter((p) => p.error);
  const sites = view.projects.map((p) => ({ ...p, ...(state.gps ? whereIs(spot, p) : {}) }))
    .sort((a, b) => (a.metres ?? 1e9) - (b.metres ?? 1e9));

  if (busy) return <main className="pp-page pp-center" role="status"><div className="pp-spin" /><h1>Espere um momento…</h1></main>;
  if (done) return (
    <main className={`pp-page pp-center pp-done pp-done-${done.kind}`} role="status" onClick={() => setDone(null)}>
      <div className="pp-tick">{ICON.ok}</div>
      <h1>{DONE[done.kind]}</h1>
      <p className="pp-time">{clock(done.at)}</p>
      {done.saved === 'telemovel' && <p>Sem internet. Ficou guardado no telemóvel e segue sozinho quando houver rede.</p>}
    </main>
  );
  if (ask === 'obra') return (
    <main className="pp-page">
      <h1 className="pp-question">Em que obra está?</h1>
      {state.gps && spot.lat == null && <p className="pp-warn">Não conseguimos confirmar onde está. Escolha a obra na mesma.</p>}
      {sites.map((p) => (
        <button key={p.id} className={`pp-site${p.location === 'fora' ? ' pp-site-far' : ''}`} onClick={() => (p.location === 'fora' ? setAsk({ far: p, kind: 'entrada' }) : punch('entrada', p.id, spot))}>
          <b>{p.name}</b>{p.address && <span>{p.address}</span>}
          {p.location === 'na_obra' && <em>Está aqui</em>}
          {p.location === 'fora' && <span>Está longe desta obra ({far(p.metres)})</span>}
        </button>
      ))}
      <button className="pp-link" onClick={() => setAsk(null)}>Voltar atrás</button>
    </main>
  );
  if (ask?.far) return (
    <main className="pp-page pp-center" role="alert">
      <h1 className="pp-question">Está longe da obra</h1>
      <p><b>{ask.far.name}</b>{ask.far.address && <><br />{ask.far.address}</>}</p>
      <p>Quando chegar à obra, carregue no botão verde.</p>
      <button className="pp-big pp-green" onClick={() => (ask.kind === 'entrada' ? choose() : punch(ask.kind))}><span>Já cheguei</span></button>
      <button className="pp-big pp-grey" onClick={() => setAsk(null)}><span>Voltar atrás</span></button>
    </main>
  );
  if (ask === 'saida') return (
    <main className="pp-page pp-center">
      <h1 className="pp-question">Vai sair desta obra?</h1>
      {view.project && <p>{view.project}</p>}
      <button className="pp-big pp-red" onClick={() => punch('saida')}><span>Sim, sair</span></button>
      <button className="pp-big pp-grey" onClick={() => setAsk(null)}><span>Não</span></button>
    </main>
  );

  return (
    <main className="pp-page">
      <header className="pp-head">
        <p>Olá, {view.name.split(' ')[0]}</p>
        <div className={`pp-state pp-state-${view.state}`}>
          <strong>{view.state === 'fora' ? 'Não está a trabalhar' : view.state === 'pausa' ? 'Em pausa' : 'A trabalhar'}</strong>
          {view.state !== 'fora' && <span>desde as {clock(view.last_at)}{view.project ? ` · ${view.project}` : ''}</span>}
        </div>
      </header>
      {error && <p role="alert" className="pp-error">{error}</p>}
      {view.forgot_exit && <p className="pp-warn">Da última vez faltou marcar a saída. Avise o escritório.</p>}
      {(!online || waiting.length > 0) && <p className="pp-warn">{waiting.length ? `Sem internet: ${waiting.length === 1 ? '1 picagem guardada' : `${waiting.length} picagens guardadas`} no telemóvel.` : 'Sem internet. Pode picar o ponto na mesma.'}</p>}
      {refused.map((p) => <div key={p.id} className="pp-error" role="alert"><b>{KIND[p.kind]} das {clock(p.at)} não foi aceite.</b> {p.error} <button onClick={() => { store.dismiss(p.id); setQueue(store.queue()); }}>Já avisei o escritório</button></div>)}
      <div className="pp-actions">
        {view.state === 'fora' && (view.projects.length
          ? <button className="pp-big pp-green pp-huge" onClick={choose}>{ICON.entrada}<span>Entrar</span></button>
          : <p className="pp-warn">Não há nenhuma obra em curso. Fale com o escritório.</p>)}
        {view.state === 'a_trabalhar' && <button className="pp-big pp-amber" onClick={() => punch('pausa')}>{ICON.pausa}<span>Pausa</span></button>}
        {view.state === 'pausa' && <button className="pp-big pp-green" onClick={() => punch('retoma')}>{ICON.retoma}<span>Voltar ao trabalho</span></button>}
        {view.state !== 'fora' && <button className="pp-big pp-red" onClick={() => setAsk('saida')}>{ICON.saida}<span>Sair</span></button>}
      </div>
      <button className="pp-hours" onClick={() => setHours(true)}>As minhas horas</button>
      {state.rules && <details className="pp-rules">
        <summary>Ler as regras</summary>
        <Rules rules={state.rules} />
        {state.signed_at && <p className="pp-center-text">Assinado por si em {new Date(state.signed_at).toLocaleDateString('pt-PT', { timeZone: 'Europe/Lisbon' })}, às {clock(state.signed_at)}.</p>}
      </details>}
    </main>
  );
}

function Register({ userName, onDone }) {
  const [name, setName] = useState(userName);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    const { error: err } = await rpc('ponto_request_access', { p_name: name });
    if (err) setError(err.code ? err.message : 'Sem ligação. Tente outra vez.'); else onDone();
  };
  return (
    <Message title="Qual é o seu nome?">
      <form onSubmit={submit}>
        <input aria-label="O seu nome" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={120} />
        <button className="pp-big pp-green"><span>Pedir acesso</span></button>
      </form>
      {error && <p role="alert" className="pp-error">{error}</p>}
      <button className="pp-link" onClick={() => supabase.auth.signOut()}>Não é esta conta</button>
    </Message>
  );
}

// As mesmas regras no primeiro aviso e, depois de assinadas, minimizadas no ecrã principal.
const Rules = ({ rules }) => (
  <ul className="pp-info">{rules.map((rule) => <li key={rule}>{rule.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}</li>)}</ul>
);

// Guarda só o desenho, em coordenadas de 600 x 240.
function SignaturePad({ strokes, setStrokes }) {
  const drawing = useRef(false);
  const point = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const fit = (v, max) => Math.max(0, Math.min(max, Math.round(v * max)));
    return [fit((e.clientX - box.left) / box.width, 600), fit((e.clientY - box.top) / box.height, 240)];
  };
  const down = (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); drawing.current = true; const p = point(e); setStrokes((s) => [...s, [p]]); };
  const move = (e) => {
    if (!drawing.current) return;
    const p = point(e);
    setStrokes((s) => {
      const last = s.at(-1), [x, y] = last.at(-1);
      return Math.hypot(p[0] - x, p[1] - y) < 4 ? s : [...s.slice(0, -1), [...last, p]];
    });
  };
  const up = () => { drawing.current = false; };
  return (
    <svg className="pp-sign" viewBox="0 0 600 240" role="img" aria-label="Quadro para assinar com o dedo" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <line x1="40" y1="190" x2="560" y2="190" stroke="#94a3b8" strokeWidth="2" strokeDasharray="8 8" />
      <path d={inkPath(strokes)} fill="none" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Info({ state, onDone }) {
  const [error, setError] = useState('');
  const [strokes, setStrokes] = useState([]);
  const [busy, setBusy] = useState(false);
  const accept = async () => {
    if (!inkEnough(strokes)) { setError('Falta assinar. Escreva o seu nome com o dedo no quadro branco.'); return; }
    setBusy(true); setError('');
    const { error: e } = await rpc('ponto_sign_rules', { p_version: state.rules_version, p_signature: inkPath(strokes) });
    setBusy(false);
    if (e) setError(e.code === 'P0001' ? e.message : 'Sem ligação. Tente outra vez.');
    if (!e || e.code === 'P0001') onDone();
  };
  return (
    <main className="pp-page">
      <h1 className="pp-question">Antes de começar</h1>
      <Rules rules={state.rules} />
      <h2 className="pp-question">Assine aqui com o dedo</h2>
      <SignaturePad strokes={strokes} setStrokes={(s) => { setError(''); setStrokes(s); }} />
      <p className="pp-signer"><span>{state.name}</span>{strokes.length > 0 && <button onClick={() => setStrokes([])}>Apagar e repetir</button>}</p>
      {error && <p role="alert" className="pp-error">{error}</p>}
      <button className="pp-big pp-green" onClick={accept} disabled={busy}><span>{busy ? 'A guardar…' : 'Li, concordo e assino'}</span></button>
    </main>
  );
}

const monthStart = (offset) => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth() + offset, 1)).toISOString().slice(0, 10); };

function Hours({ onBack }) {
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const month = monthStart(offset);
  useEffect(() => {
    let active = true;
    setData(null); setFailed(false);
    rpc('ponto_my_month', { p_month: month }).then(({ data: d, error }) => { if (active) (error ? setFailed(true) : setData(d)); }, () => active && setFailed(true));
    return () => { active = false; };
  }, [month]);
  const title = new Date(month + 'T12:00:00Z').toLocaleDateString('pt-PT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <main className="pp-page">
      <button className="pp-back" onClick={onBack}>← Voltar</button>
      <div className="pp-month">
        <button onClick={() => setOffset(offset - 1)} aria-label="Mês anterior">‹</button>
        <h1>{title}</h1>
        <button onClick={() => setOffset(offset + 1)} disabled={offset >= 0} aria-label="Mês seguinte">›</button>
      </div>
      {failed && <p className="pp-warn">Sem ligação. As horas aparecem quando houver internet.</p>}
      {!data && !failed && <p>A carregar…</p>}
      {data && <>
        <div className="pp-total"><span>Total do mês</span><strong>{hm(data.total)}</strong>{data.adjusted !== 0 && <small>{hm(data.worked)} marcadas, {data.adjusted > 0 ? '+' : ''}{hm(data.adjusted)} de acertos</small>}</div>
        {data.days.length === 0 && <p>Ainda não há horas neste mês.</p>}
        {data.days.map((d) => (
          <section key={d.day} className="pp-day">
            <h2><span>{new Date(d.day + 'T12:00:00Z').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', timeZone: 'UTC' })}</span><b>{hm(d.total)}</b></h2>
            {d.punches.map((p) => <p key={p.id}><time>{clock(p.at)}</time> {KIND[p.kind]}{p.kind === 'entrada' ? ` · ${p.project}` : ''}{WHERE[p.location_status] && <em>{WHERE[p.location_status]}</em>}</p>)}
            {d.missing && <p className="pp-warn">Faltou marcar a saída. Estas horas não contam até o escritório acertar.</p>}
            {d.adjustments.filter((a) => !a.voided).map((a) => <p key={a.id} className="pp-adjust">Acerto: <b>{a.minutes > 0 ? '+' : ''}{hm(a.minutes)}</b> · {a.reason} ({a.by})</p>)}
          </section>
        ))}
      </>}
    </main>
  );
}
