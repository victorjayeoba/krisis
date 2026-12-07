import type { Pin } from "@/lib/report";

const PITCH = 17;
const LABEL_W = 108;
const LEAD = 22;
const BODY_W = 112;

function pinColor(label: string, on: boolean) {
  if (!on) return "var(--color-sheet)";
  if (label === "scam") return "var(--color-scam)";
  if (label === "caution") return "var(--color-risky)";
  return "var(--color-ink)";
}

/** A circuit drawn as a chip package: inputs on the left, outputs on the right, filled pins are 1. */
export function Chip({
  code,
  name,
  id,
  gates,
  inputs,
  outputs,
  note,
}: {
  code: string;
  name: string;
  id: number;
  gates: number;
  inputs: Pin[];
  outputs: Pin[];
  note?: string;
}) {
  const rows = Math.max(inputs.length, outputs.length, 4);
  const bodyH = rows * PITCH + 14;
  const w = LABEL_W * 2 + LEAD * 2 + BODY_W;
  const h = bodyH + 4;
  const bx = LABEL_W + LEAD;
  const pinY = (i: number, n: number) => 2 + (bodyH - n * PITCH) / 2 + i * PITCH + PITCH / 2;

  const side = (pins: Pin[], left: boolean) =>
    pins.map((p, i) => {
      const y = pinY(i, pins.length);
      const x0 = left ? LABEL_W : bx + BODY_W;
      const end = left ? x0 : x0 + LEAD - 7;
      return (
        <g key={p.label}>
          <line x1={x0} x2={x0 + LEAD} y1={y} y2={y} stroke="var(--color-pin)" strokeWidth={1.5} />
          <rect
            x={end}
            y={y - 3.5}
            width={7}
            height={7}
            fill={pinColor(p.label, p.on)}
            stroke={p.on ? "none" : "var(--color-pin)"}
            strokeWidth={1.2}
          />
          <text
            x={left ? LABEL_W - 6 : x0 + LEAD + 6}
            y={y + 4}
            textAnchor={left ? "end" : "start"}
            fontSize={11.5}
            fill={p.on ? "var(--color-ink)" : "var(--color-muted)"}
            fontWeight={p.on ? 600 : 400}
          >
            {p.value !== undefined ? `${p.label} ${p.value}` : p.label}
          </text>
        </g>
      );
    });

  return (
    <figure className="min-w-0">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full"
        role="img"
        aria-label={`${code} ${name}: ${outputs.map((o) => `${o.label} ${o.on ? 1 : 0}`).join(", ")}`}
      >
        {side(inputs, true)}
        {side(outputs, false)}
        <rect
          x={bx}
          y={2}
          width={BODY_W}
          height={bodyH}
          rx={2}
          fill="var(--color-sheet)"
          stroke="var(--color-ink)"
          strokeWidth={1.5}
        />
        <path
          d={`M ${bx + BODY_W / 2 - 9} 2 a 9 9 0 0 0 18 0`}
          fill="var(--color-paper)"
          stroke="var(--color-ink)"
          strokeWidth={1.5}
        />
        <text
          x={bx + BODY_W / 2}
          y={bodyH / 2 - 4}
          textAnchor="middle"
          fontSize={30}
          fontWeight={800}
          style={{ fontStretch: "68%" }}
          fill="var(--color-ink)"
        >
          {code}
        </text>
        <text
          x={bx + BODY_W / 2}
          y={bodyH / 2 + 14}
          textAnchor="middle"
          fontSize={12}
          fill="var(--color-ink)"
        >
          {name}
        </text>
        <text
          x={bx + BODY_W / 2}
          y={bodyH / 2 + 29}
          textAnchor="middle"
          fontSize={10.5}
          fill="var(--color-muted)"
        >
          #{id}, {gates.toLocaleString("en")} gates
        </text>
      </svg>
      {note && <figcaption className="mt-1 text-[13px] leading-snug text-muted">{note}</figcaption>}
    </figure>
  );
}
