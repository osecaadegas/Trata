import { supabase } from "../../lib/supabase";
import schema from "./schema.json";
import { decodeRow, encodeRow, makeCore } from "./records.mjs";
export { makeCore };
const model = schema as Record<string, any>;
const orders: Record<string, string> = {
  users: "name",
  contacts: "created_at",
  properties: "listed_at",
  deals: "created_at",
  activities: "due_at",
  visits: "scheduled_at",
  communications: "at",
  documents: "created_at",
  campaigns: "created_at",
  valuations: "requested_at",
  notifications: "created_at",
  settings: "key",
  projects: "created_at",
};
export async function listEntity(entity: string) {
  const spec = model[entity];
  if (!spec) throw new Error("Módulo desconhecido.");
  const all: any[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase
      .from(spec.table)
      .select("*")
      .order(orders[entity], {
        ascending: entity === "users" || entity === "settings",
        nullsFirst: false,
      })
      .order("id")
      .range(offset, offset + 499);
    if (error) throw new Error(error.message);
    all.push(...data.map((r: any) => decodeRow(r, spec.columns)));
    if (data.length < 500) break;
  }
  return all;
}
export async function loadCore(obras = false) {
  const entries = await Promise.all(
    Object.keys(model)
      .filter((entity) => obras || entity !== "projects")
      .map(async (entity) => [
      entity,
      await listEntity(entity),
    ]),
  );
  return makeCore(Object.fromEntries(entries));
}
export async function saveEntity(
  entity: string,
  opts: { method?: string; id?: string; body?: Record<string, unknown> } = {},
) {
  const spec = model[entity];
  if (!spec) throw new Error("Módulo desconhecido.");
  const method = opts.method || "POST";
  if (method !== "POST" && !opts.id) throw new Error("Identificador em falta.");
  const table = supabase.from(spec.table);
  let result;
  if (method === "DELETE")
    result = await table.delete().eq("id", opts.id).select("id").single();
  else {
    const body = encodeRow(opts.body, spec.columns, method === "POST");
    result = await (
      method === "POST"
        ? table.insert(body)
        : table.update(body).eq("id", opts.id)
    )
      .select("*")
      .single();
  }
  if (result.error) {
    const messages: Record<string, string> = {
      "42501": "Não tem permissão para esta operação.",
      "23505": "Já existe um registo com esta referência ou e-mail.",
      "23503":
        "Um dos registos relacionados deixou de existir. Atualize a página e tente novamente.",
      "23514":
        "Verifique os valores introduzidos. Existem campos fora dos limites permitidos.",
      "23502": "Preencha todos os campos obrigatórios.",
      PGRST116: "O registo não existe ou não tem permissão para o alterar.",
    };
    throw new Error(messages[result.error.code] || result.error.message);
  }
  window.dispatchEvent(new Event("crm-refresh"));
  return {
    ok: true,
    row:
      method === "DELETE" ? result.data : decodeRow(result.data, spec.columns),
  };
}
export async function accessCrm() {
  const { data, error } = await supabase.rpc("crm_access");
  if (error)
    throw new Error(
      "Não foi possível verificar o acesso ao CRM. " + error.message,
    );
  return data as { allowed: boolean; admin: boolean; obras?: boolean };
}
