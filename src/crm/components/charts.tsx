import { cn } from "@crm/lib/utils";

export type Point = { label: string; value: number; color?: string };

/* ------------------------------------------------------------------ bars */

export function BarsChart({
  data,
  height = 170,
  color = "#7cfa27",
  format = (v: number) => String(v),
}: {
  data: Point[];
  height?: number;
  color?: string;
  format?: (v: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="w-full">
      <div className="flex items-end gap-1.5 sm:gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div
            key={`${d.label}-${i}`}
            className="group relative flex h-full flex-1 flex-col justify-end"
          >
            <span className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-md border border-line bg-base px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-t1 opacity-0 shadow-lg transition group-hover:opacity-100">
              {format(d.value)}
            </span>
            <div
              className="w-full rounded-t-md transition-all duration-300 group-hover:brightness-125"
              style={{
                height: `${Math.max(2, (d.value / max) * (height - 26))}px`,
                background: `linear-gradient(to top, ${d.color ?? color}22, ${d.color ?? color})`,
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2">
        {data.map((d, i) => (
          <span
            key={`${d.label}-l-${i}`}
            className="flex-1 truncate text-center text-[10px] text-t4"
          >
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- horizontal */

export function HBars({
  data,
  format = (v: number) => String(v),
}: {
  data: Point[];
  format?: (v: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-2.5">
      {data.map((d, i) => (
        <div key={`${d.label}-${i}`} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <span className="truncate text-xs font-medium text-t2">
              {d.label}
            </span>
            <span className="shrink-0 text-xs font-semibold text-t1">
              {format(d.value)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-line/50">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(d.value / max) * 100}%`,
                background: `linear-gradient(to right, ${d.color ?? "#7cfa27"}, ${d.color ?? "#7cfa27"}88)`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- funnel */

export function FunnelChart({ data }: { data: Point[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-2">
      {data.map((d, i) => {
        const w = 30 + (d.value / max) * 70;
        return (
          <div key={`${d.label}-${i}`} className="flex items-center gap-3">
            <span className="w-24 shrink-0 truncate text-right text-[11px] font-medium text-t3 sm:w-28">
              {d.label}
            </span>
            <div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-white/[0.03]">
              <div
                className="flex h-full items-center justify-end rounded-lg px-2 transition-all duration-500"
                style={{
                  width: `${w}%`,
                  background: `linear-gradient(to right, ${d.color ?? "#7cfa27"}26, ${d.color ?? "#7cfa27"})`,
                }}
              >
                <span className="text-[11px] font-bold text-[#06210a] mix-blend-normal">
                  {d.value}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ----------------------------------------------------------------- donut */

export function Donut({
  data,
  size = 168,
  thickness = 20,
  centerLabel,
  centerValue,
}: {
  data: Point[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = (size - thickness) / 2;
  const circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#1f3044"
            strokeWidth={thickness}
          />
          {data.map((d, i) => {
            const len = (d.value / total) * circ;
            const off = acc;
            acc += len;
            return (
              <circle
                key={`${d.label}-${i}`}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={d.color ?? "#7cfa27"}
                strokeWidth={thickness}
                strokeDasharray={`${len} ${circ - len}`}
                strokeDashoffset={-off}
                strokeLinecap="butt"
              >
                <title>{`${d.label}: ${d.value}`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-xl font-bold text-t1">{centerValue ?? total}</p>
            {centerLabel ? (
              <p className="text-[10px] uppercase tracking-wider text-t4">
                {centerLabel}
              </p>
            ) : null}
          </div>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-1.5">
        {data.map((d, i) => (
          <li
            key={`${d.label}-l-${i}`}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-sm"
                style={{ background: d.color ?? "#7cfa27" }}
              />
              <span className="truncate text-t2">{d.label}</span>
            </span>
            <span className="shrink-0 font-semibold text-t1">
              {d.value}
              <span className="ml-1 text-[10px] text-t4">
                {Math.round((d.value / total) * 100)}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ area */

export function AreaChart({
  data,
  height = 180,
  color = "#7cfa27",
  format = (v: number) => String(v),
}: {
  data: Point[];
  height?: number;
  color?: string;
  format?: (v: number) => string;
}) {
  const w = 600;
  const h = height;
  const pad = 12;
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0;
  const pts = data.map(
    (d, i) =>
      [pad + i * step, h - pad - (d.value / max) * (h - pad * 3)] as const,
  );
  const line = pts
    .map(
      (p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`,
    )
    .join(" ");
  const area = `${line} L${(pad + (data.length - 1) * step).toFixed(1)},${h - pad} L${pad},${h - pad} Z`;
  const id = `grad-${color.replace("#", "")}`;
  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-auto w-full"
        preserveAspectRatio="none"
        style={{ height }}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.45" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={pad}
            x2={w - pad}
            y1={h * f}
            y2={h * f}
            stroke="#1f3044"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
        ))}
        <path d={area} fill={`url(#${id})`} />
        <path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {pts.map((p, i) => (
          <g key={i}>
            <circle
              cx={p[0]}
              cy={p[1]}
              r="3.2"
              fill="#0f172a"
              stroke={color}
              strokeWidth="2"
            >
              <title>{`${data[i].label}: ${format(data[i].value)}`}</title>
            </circle>
          </g>
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-1">
        {data.map((d, i) => (
          <span key={`${d.label}-${i}`} className="text-[10px] text-t4">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- legend */

export function Legend({
  items,
  className,
}: {
  items: Point[];
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}
    >
      {items.map((it) => (
        <span
          key={it.label}
          className="flex items-center gap-1.5 text-[11px] text-t3"
        >
          <span
            className="size-2 rounded-full"
            style={{ background: it.color ?? "#7cfa27" }}
          />
          {it.label}
          <b className="font-semibold text-t1">{it.value}</b>
        </span>
      ))}
    </div>
  );
}
