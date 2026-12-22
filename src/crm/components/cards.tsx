import Link from "@crm/lib/link";
import type { ReactNode } from "react";
import type { Property } from "@crm/db/schema";
import {
  BUSINESS_TYPE,
  PROPERTY_STATUS,
  PROPERTY_TYPE,
  eur,
  num,
  toneOf,
} from "@crm/lib/utils";
import { Badge } from "./ui";
import { IconArea, IconBath, IconBed, IconPin } from "./icons";

export function PropertyCard({
  property,
  href,
  fit,
  footer,
}: {
  property: Property;
  href: string;
  fit?: number;
  footer?: ReactNode;
}) {
  const st = toneOf(PROPERTY_STATUS, property.status);
  const cover = property.photos[0];
  return (
    <Link href={href} className="block">
      <article className="card card-hover group h-full overflow-hidden">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-input">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt={property.title}
              loading="lazy"
              className="size-full object-cover transition duration-500 group-hover:scale-[1.06]"
            />
          ) : (
            <div className="grid size-full place-items-center text-t5">
              <IconPin width={28} height={28} />
            </div>
          )}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-black/70 to-transparent p-2.5">
            <Badge
              label={BUSINESS_TYPE[property.business] ?? property.business}
              cls="bg-accent/90 text-[#06210a]"
            />
            <Badge
              label={st.label}
              cls={`${st.cls} backdrop-blur`}
              dot={st.dot}
            />
          </div>
          {typeof fit === "number" ? (
            <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-black/70 px-2 py-1 text-[11px] font-bold text-accent backdrop-blur">
              {fit}% compatível
            </span>
          ) : null}
          <span className="absolute right-2.5 bottom-2.5 rounded-lg bg-black/75 px-2 py-1 text-[13px] font-extrabold text-t1 backdrop-blur">
            {eur(property.price)}
          </span>
        </div>
        <div className="space-y-2 p-3.5">
          <div>
            <p className="text-[10.5px] font-bold tracking-wider text-accent/80 uppercase">
              {property.reference}
            </p>
            <h3 className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug font-semibold text-t1">
              {property.title}
            </h3>
          </div>
          <p className="flex items-center gap-1 truncate text-[11.5px] text-t4">
            <IconPin width={13} height={13} className="shrink-0" />
            {property.parish}, {property.municipality} · {property.district}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line/60 pt-2 text-[11.5px] text-t3">
            <span className="inline-flex items-center gap-1">
              <IconBed width={14} height={14} className="text-t4" />{" "}
              {property.bedrooms ?? 0}
            </span>
            <span className="inline-flex items-center gap-1">
              <IconBath width={14} height={14} className="text-t4" />{" "}
              {property.bathrooms ?? 0}
            </span>
            <span className="inline-flex items-center gap-1">
              <IconArea width={14} height={14} className="text-t4" />{" "}
              {num(property.area)} m²
            </span>
            <span className="ml-auto rounded-md bg-white/5 px-1.5 py-0.5 text-[10.5px] text-t3">
              {PROPERTY_TYPE[property.type] ?? property.type}
            </span>
          </div>
          {footer}
        </div>
      </article>
    </Link>
  );
}
