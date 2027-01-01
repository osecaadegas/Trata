// Lógica das picagens, sem interface. As picagens feitas sem rede ficam numa fila neste telemóvel.
export const NEXT = { entrada: 'a_trabalhar', pausa: 'pausa', retoma: 'a_trabalhar', saida: 'fora' };

const read = (storage, key, fallback) => {
  try { return JSON.parse(storage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (storage, key, value) => { try { storage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

export const newId = () => crypto.randomUUID ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));

/** O que o ecrã deve mostrar: o último estado do servidor mais as picagens por enviar. */
export function applyQueue(state, queue) {
  if (!state || state.status !== 'ativo') return state;
  return queue.filter((p) => !p.error).reduce((s, p) => {
    const project = s.projects.find((x) => x.id === p.project) ;
    return { ...s, state: NEXT[p.kind], last_at: p.at, forgot_exit: false,
      project: p.kind === 'entrada' ? project?.name || s.projects[0]?.name : p.kind === 'saida' ? null : s.project };
  }, state);
}

/** Só uma recusa das regras do ponto é definitiva. Falta de rede, servidor em baixo ou sessão expirada tentam-se outra vez. */
export const isRefused = (error) => /^(P0001|22|23)/.test(error?.code || '') || (error?.code === '42501' && /escritório/.test(error.message || ''));

export function createPunchStore({ userId, rpc, storage = localStorage }) {
  const qKey = `pica-ponto:fila:${userId}`, sKey = `pica-ponto:estado:${userId}`;
  let flushing = null;
  const queue = () => read(storage, qKey, []);
  const cached = () => read(storage, sKey, null);
  const remember = (s) => { write(storage, sKey, s); return s; };
  const args = (p) => ({ p_kind: p.kind, p_client_id: p.id, p_project_id: p.project || null, p_lat: p.lat ?? null, p_lng: p.lng ?? null, p_accuracy: p.accuracy ?? null, p_at: p.offline ? p.at : null, p_location: p.location ?? null });
  const send = async (p) => {
    let res;
    try { res = await rpc('ponto_punch', args(p)); } catch (e) { res = { error: { message: e.message } }; }
    if (res.error) throw res.error;
    return remember(res.data);
  };
  const drain = async () => {
    for (;;) {
      const next = queue().find((p) => !p.error);
      if (!next) return;
      try {
        await send(next);
        write(storage, qKey, queue().filter((p) => p.id !== next.id));
      } catch (error) {
        if (!isRefused(error)) return;
        // Recusada: fica à vista do trabalhador para a dizer ao escritório.
        write(storage, qKey, queue().map((p) => (p.id === next.id ? { ...p, error: error.message } : p)));
      }
    }
  };
  const flush = () => (flushing ??= drain().finally(() => { flushing = null; }));
  return {
    queue, cached, flush,
    async refresh() {
      await flush();
      const { data, error } = await rpc('ponto_my_state');
      if (error) throw error;
      return remember(data);
    },
    /** Devolve { saved: 'servidor' | 'telemovel' } ou lança o motivo da recusa. */
    async punch({ kind, project, position }) {
      const p = { id: newId(), kind, project, at: new Date().toISOString(), ...position };
      await flush();
      if (!queue().some((x) => !x.error)) {
        try { await send(p); return { saved: 'servidor', at: cached().last_at }; }
        catch (error) { if (isRefused(error)) throw error; }
      }
      // O mesmo id segue na fila: se o primeiro envio tiver chegado, não fica a dobrar.
      if (!write(storage, qKey, [...queue(), { ...p, offline: true }])) throw new Error('Não foi possível guardar. Telefone ao escritório.');
      return { saved: 'telemovel', at: p.at };
    },
    dismiss(id) { write(storage, qKey, queue().filter((p) => p.id !== id)); },
  };
}

/** Um único ponto, pedido só quando se carrega no botão. Se falhar, a picagem segue sem localização. */
export function locateOnce(geo = globalThis.navigator?.geolocation, timeout = 10000) {
  return new Promise((resolve) => {
    if (!geo) return resolve({});
    const guard = setTimeout(() => resolve({}), timeout + 2000);
    const done = (v) => { clearTimeout(guard); resolve(v); };
    geo.getCurrentPosition(
      ({ coords }) => done({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
      () => done({}),
      { enableHighAccuracy: true, timeout, maximumAge: 0 },
    );
  });
}

const rad = (d) => (d * Math.PI) / 180;
export const distance = (a, b) => Math.round(6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(
  Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2))));

/** Compara o ponto com a obra aqui no telemóvel. Na dúvida (GPS pouco exato ou sem sinal) nunca diz que está longe. */
export function whereIs(position, project) {
  if (project?.lat == null) return { location: 'obra_sem_morada' };
  if (position?.lat == null) return { location: 'sem_localizacao' };
  const metres = distance(position, { lat: Number(project.lat), lng: Number(project.lng) });
  if (metres <= project.radius_m) return { location: 'na_obra', metres };
  return { location: metres - (position.accuracy || 0) <= project.radius_m ? 'impreciso' : 'fora', metres };
}

export const hm = (minutes) => {
  const m = Math.abs(Math.round(minutes));
  return `${minutes < 0 ? '-' : ''}${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
};
export const clock = (at) => new Date(at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon' });

/** A assinatura: traços em coordenadas inteiras, sem tempos nem pressão. */
export const inkPath = (strokes) => strokes.map((s) => s.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + (s.length === 1 ? `L${s[0][0]} ${s[0][1]}` : '')).join('');
/** Um toque ou um risco curto não é uma assinatura. */
export const inkEnough = (strokes) => strokes.reduce((t, s) => t + s.slice(1).reduce((d, p, i) => d + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0), 0) > 250 && inkPath(strokes).length >= 40;
