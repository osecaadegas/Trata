import { eur } from "@crm/lib/utils";
import type { Core } from "@crm/lib/data";
import type { Opt } from "@crm/lib/fields";

export function buildOptions(core: Core): Opt {
  return {
    campaigns: core.campaigns.map((c) => ({ value: c.id, label: c.name })),
    users: core.users
      .filter((u) => u.active)
      .map((u) => ({ value: u.id, label: u.name })),
    contacts: core.contacts.map((c) => ({
      value: c.id,
      label: `${c.name}${c.phone ? ` · ${c.phone}` : ""}`,
    })),
    properties: core.properties.map((p) => ({
      value: p.id,
      label: `${p.reference} — ${p.title} (${eur(p.price)})`,
    })),
    deals: core.deals.map((d) => ({ value: d.id, label: d.title })),
  };
}
