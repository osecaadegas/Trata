import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export async function ponto<T = any>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await supabase.rpc("ponto_" + name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
/** Lê dados do ponto e volta a ler quando o CRM é atualizado. */
export function usePonto<T = any>(
  name: string,
  args: Record<string, unknown>,
  initial: T | null = null,
) {
  const [data, setData] = useState<T | null>(initial);
  const [error, setError] = useState("");
  const key = JSON.stringify(args);
  const load = useCallback(async () => {
    try {
      setData(await ponto<T>(name, JSON.parse(key)));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [name, key]);
  useEffect(() => {
    load();
    window.addEventListener("crm-refresh", load);
    window.addEventListener("focus", load);
    const timer = setInterval(load, 60000);
    return () => {
      window.removeEventListener("crm-refresh", load);
      window.removeEventListener("focus", load);
      clearInterval(timer);
    };
  }, [load]);
  return { data, error, reload: load };
}
export const hm = (minutes: number) => {
  const m = Math.abs(Math.round(minutes));
  return `${minutes < 0 ? "-" : ""}${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`;
};
export const clock = (at: string) =>
  new Date(at).toLocaleTimeString("pt-PT", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Lisbon",
  });
export const thisMonth = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" }).slice(0, 7);
/** Aceita "41.5350, -8.4408" ou um link do Google Maps com as coordenadas. */
export function parseCoords(text: string): { lat: number; lng: number } | null {
  const t = text.trim();
  const n = "(-?\\d{1,3}\\.\\d+)";
  const m =
    t.match(new RegExp(`!3d${n}!4d${n}`)) ||
    t.match(new RegExp(`@${n},${n}`)) ||
    t.match(new RegExp(`[?&](?:q|query|ll|destination)=${n}(?:,|%2C)\\s*\\+?${n}`, "i")) ||
    t.match(new RegExp(`^${n}\\s*[,; ]\\s*${n}$`));
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
/** "1:30", "1h30", "1,5" ou "1.5" em minutos. */
export function parseDuration(text: string): number | null {
  const t = text.trim().toLowerCase();
  const hmm = t.match(/^(\d{1,2})\s*[:h]\s*(\d{1,2})?$/);
  if (hmm) return Number(hmm[2] || 0) < 60 ? Number(hmm[1]) * 60 + Number(hmm[2] || 0) : null;
  if (/^\d{1,2}([.,]\d{1,2})?$/.test(t)) return Math.round(Number(t.replace(",", ".")) * 60);
  return null;
}
export const LOCATION: Record<string, { label: string; cls: string }> = {
  na_obra: { label: "Na obra", cls: "bg-accent/15 text-accent" },
  fora: { label: "Longe da obra", cls: "bg-danger/15 text-[#fca5a5]" },
  impreciso: { label: "GPS pouco exato", cls: "bg-warn/15 text-[#fcd34d]" },
  sem_localizacao: { label: "Sem localização", cls: "bg-warn/15 text-[#fcd34d]" },
  obra_sem_morada: { label: "Obra sem ponto no mapa", cls: "bg-white/5 text-t3" },
  desligada: { label: "GPS desligado", cls: "bg-white/5 text-t3" },
};
export const KIND: Record<string, string> = {
  entrada: "Entrada",
  pausa: "Pausa",
  retoma: "Voltou",
  saida: "Saída",
};
export const PROJECT_STATUS: Record<string, { label: string; cls: string }> = {
  planeado: { label: "Planeado", cls: "bg-info/15 text-[#93c5fd]" },
  em_curso: { label: "Em curso", cls: "bg-accent/15 text-accent" },
  pausado: { label: "Pausado", cls: "bg-warn/15 text-[#fcd34d]" },
  concluido: { label: "Concluído", cls: "bg-white/5 text-t3" },
};
