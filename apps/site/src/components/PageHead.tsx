import type { ScanProgress } from "@/lib/chain";
import { Scan } from "./Scan";

/** Serif page title whose last words scan in green, plus a muted intro. */
export function PageHead({
  lead,
  scan,
  children,
}: {
  lead: string;
  scan: string;
  children: React.ReactNode;
}) {
  return (
    <section className="max-w-[860px] pb-14">
      <h1 className="font-heading text-[clamp(44px,7vw,88px)] leading-[1.02] font-light tracking-[-0.02em]">
        {lead} <br />
        <Scan text={scan} delay={0.3} />
      </h1>
      <div className="mt-6 max-w-[560px] text-[17px] leading-relaxed text-white/60">{children}</div>
    </section>
  );
}

export function Status({ error, loading }: { error: string; loading: string }) {
  if (error) return <p className="text-[#ff6b5e]">{error}</p>;
  return <p className="text-white/50">{loading}</p>;
}

/** One quiet line under a list while its log scan is still walking back to the deploy block. */
export function ScanLine({ progress, done }: { progress?: ScanProgress; done: boolean }) {
  if (done || !progress) return null;
  const pct = Number((progress.scanned * 100n) / (progress.total || 1n));
  return (
    <p className="mt-4 text-sm text-white/40">
      Scanning X Layer: {progress.scanned.toLocaleString("en")} of{" "}
      {progress.total.toLocaleString("en")} blocks ({pct}%)
    </p>
  );
}
