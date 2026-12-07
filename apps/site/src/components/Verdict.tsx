import { verdictOf, type Report } from "@/lib/report";

export const WORD = { scam: "Scam", risky: "Caution", clear: "Clear" } as const;
export const TONE = { scam: "#ff6b5e", risky: "#f2b84b", clear: "#99ff4b" } as const;

/** A small verdict tag: coloured dot and word. */
export function Verdict({ report }: { report: Pick<Report, "risky" | "scam"> }) {
  const v = verdictOf(report as Report);
  return (
    <span className="inline-flex items-center gap-2 font-medium" style={{ color: TONE[v] }}>
      <span className="size-1.5 rounded-full" style={{ background: TONE[v] }} />
      {WORD[v]}
    </span>
  );
}
