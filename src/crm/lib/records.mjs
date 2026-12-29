export const snakeCase = (key) =>
  key.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
export const camelCase = (key) =>
  key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
export function decodeRow(row, columns) {
  const out = {};
  for (const [key, col] of Object.entries(columns)) {
    const value = row[col.name];
    out[key] = col.kind === "timestamp" && value ? new Date(value) : value;
  }
  return out;
}
export function encodeRow(body, columns, creating = false) {
  const out = {};
  for (const [key, value] of Object.entries(body || {})) {
    const col = columns[key];
    if (
      !col ||
      col.primary || col.readOnly ||
      ["createdAt", "updatedAt", "listedAt"].includes(key)
    )
      continue;
    const empty = value === "" || value == null;
    if (col.kind === "jsonb" && key !== "value" && empty) {
      out[col.name] = [];
      continue;
    }
    if (
      empty &&
      creating &&
      (col.default !== undefined || col.now || col.random)
    )
      continue;
    let next = empty ? null : value;
    if (!empty && col.kind === "jsonb" && key !== "value")
      next = Array.isArray(value)
        ? value
        : String(value)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    else if (!empty && col.kind === "timestamp") {
      const d = new Date(value);
      if (!Number.isFinite(d.getTime()))
        throw new Error("Data inválida: " + key);
      next = d.toISOString();
    } else if (!empty && ["integer", "numeric"].includes(col.kind)) {
      next = Number(value);
      if (
        !Number.isFinite(next) ||
        (col.kind === "integer" && !Number.isInteger(next))
      )
        throw new Error("Número inválido: " + key);
    } else if (col.kind === "boolean")
      next = value === true || value === "true";
    if (col.required && next === null)
      throw new Error("Campo obrigatório: " + key);
    if (next !== null && col.values && !col.values.includes(next))
      throw new Error("Opção inválida: " + key);
    out[col.name] = next;
  }
  return out;
}
export function makeCore(data) {
  const core = { ...data };
  for (const [name, entity] of Object.entries({
    user: "users",
    contact: "contacts",
    property: "properties",
    deal: "deals",
    campaign: "campaigns",
  }))
    core[name + "ById"] = new Map((core[entity] || []).map((r) => [r.id, r]));
  return core;
}
export function csvText(rows) {
  if (!rows.length) return "\ufeff";
  const keys = Object.keys(rows[0]);
  const cell = (value) => {
    let s =
      value == null
        ? ""
        : value instanceof Date
          ? value.toISOString()
          : typeof value === "object"
            ? JSON.stringify(value)
            : String(value);
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return (
    "\ufeff" +
    [
      keys.map(cell).join(";"),
      ...rows.map((r) => keys.map((k) => cell(r[k])).join(";")),
    ].join("\r\n")
  );
}
