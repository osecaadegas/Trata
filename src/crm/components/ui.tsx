import type { ReactNode } from "react";
import Link from "@crm/lib/link";
import { cn, initials, scoreColor } from "@crm/lib/utils";

export function Card({
  children,
  className,
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div className={cn("card", hover && "card-hover", className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  icon,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {icon ? (
          <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
            {icon}
          </span>
        ) : null}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-t1 sm:text-[1.7rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-1 max-w-2xl text-sm text-t3">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClass,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClass?: string;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-line/70 px-4 py-3 sm:px-5">
          <div>
            {title ? (
              <h2 className="text-sm font-semibold text-t1">{title}</h2>
            ) : null}
            {subtitle ? <p className="text-xs text-t4">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      )}
      <div className={cn("p-4 sm:p-5", bodyClass)}>{children}</div>
    </Card>
  );
}

export function Badge({
  label,
  cls,
  dot,
  size = "md",
}: {
  label: string;
  cls?: string;
  dot?: string;
  size?: "sm" | "md";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-white/5 font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]",
        cls ?? "bg-white/5 text-t3",
      )}
    >
      {dot ? (
        <span
          className="size-1.5 shrink-0 rounded-full"
          style={{ background: dot }}
        />
      ) : null}
      {label}
    </span>
  );
}

export function Avatar({
  name,
  color = "#7cfa27",
  size = 34,
}: {
  name: string;
  color?: string;
  size?: number;
}) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `${color}1f`,
        color,
        border: `1px solid ${color}44`,
      }}
      title={name}
    >
      {initials(name)}
    </span>
  );
}

export function ScoreRing({
  value,
  size = 40,
}: {
  value: number;
  size?: number;
}) {
  const c = scoreColor(value);
  const r = (size - 6) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <span
      className="relative inline-grid place-items-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#2a3a4e"
          strokeWidth="3"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={c}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={
            circ - (Math.min(100, Math.max(0, value)) / 100) * circ
          }
        />
      </svg>
      <span className="absolute text-[11px] font-bold" style={{ color: c }}>
        {value}
      </span>
    </span>
  );
}

export function Progress({
  value,
  color = "#7cfa27",
  height = 6,
}: {
  value: number;
  color?: string;
  height?: number;
}) {
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-line/60"
      style={{ height }}
    >
      <div
        className="h-full rounded-full transition-all"
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          background: color,
        }}
      />
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  delta,
  href,
  color = "#7cfa27",
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  delta?: number;
  href?: string;
  color?: string;
}) {
  const inner = (
    <Card hover={Boolean(href)} className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-t4">
            {label}
          </p>
          <p className="mt-1.5 truncate text-2xl font-bold text-t1">{value}</p>
          {hint ? (
            <p className="mt-1 truncate text-xs text-t4">{hint}</p>
          ) : null}
        </div>
        <span
          className="grid size-9 shrink-0 place-items-center rounded-xl"
          style={{
            background: `${color}1a`,
            color,
            border: `1px solid ${color}33`,
          }}
        >
          {icon}
        </span>
      </div>
      {typeof delta === "number" ? (
        <p
          className="mt-3 text-[11px] font-medium"
          style={{ color: delta >= 0 ? "#7cfa27" : "#ef4444" }}
        >
          {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}% vs. mês
          anterior
        </p>
      ) : null}
    </Card>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function EmptyState({
  title,
  hint,
  icon,
}: {
  title: string;
  hint?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line px-6 py-12 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-white/5 text-t4">
        {icon}
      </span>
      <p className="text-sm font-medium text-t2">{title}</p>
      {hint ? <p className="max-w-sm text-xs text-t4">{hint}</p> : null}
    </div>
  );
}

export function KeyValue({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-t5">
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-sm text-t2">{children || "—"}</dd>
    </div>
  );
}

export function LinkChip({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded-lg border border-accent/25 bg-accent/10 px-2 py-1 text-xs font-medium text-accent transition hover:bg-accent/20"
    >
      {children}
    </Link>
  );
}
