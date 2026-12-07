"use client";

import { PageHead, Status } from "@/components/PageHead";
import { deployment, explorer } from "@/lib/chain";
import { market } from "@/lib/events";
import { useLoad } from "@/lib/useLoad";

export default function MarketPage() {
  const { data, error } = useLoad(market);
  const max = data ? data.samples * 2 : 0;
  return (
    <>
      <PageHead lead="Beat the detector," scan="take its place.">
        Anyone can submit a detector circuit. The market scores it onchain on a public test set. If
        it beats the champion, the guard switches to it and its author earns half of every SafeSwap
        fee.
      </PageHead>
      {!data && <Status error={error} loading="Reading the market contract." />}
      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Champion", `#${data.championId}`],
              ["Score", `${data.championScore}`, ` / ${max}`],
              ["Test samples", `${data.samples}`],
            ].map(([label, value, suffix]) => (
              <div key={label} className="rounded-[28px] bg-white/[0.04] p-7">
                <p className="text-sm text-white/50">{label}</p>
                <p className="mt-6 font-heading text-[64px] leading-none font-light">
                  {value}
                  {suffix && <span className="text-[28px] text-white/40">{suffix}</span>}
                </p>
              </div>
            ))}
          </div>

          <h2 className="mt-24 font-heading text-[clamp(32px,4vw,48px)] font-light tracking-[-0.02em]">
            Leaderboard
          </h2>
          <ul className="mt-6 border-t border-white/10">
            {data.entries.map((e) => (
              <li
                key={e.id.toString()}
                className="grid grid-cols-2 gap-y-1 border-b border-white/10 py-5 sm:grid-cols-4"
              >
                <span className="text-[17px]">
                  Circuit #{e.id.toString()}
                  {e.id === data.championId && (
                    <span className="ml-3 text-sm text-[#99ff4b]">champion</span>
                  )}
                </span>
                <a
                  className="text-white/60 underline decoration-white/20 underline-offset-4 hover:text-white"
                  href={explorer("address", e.author)}
                >
                  {e.author.slice(0, 6)}…{e.author.slice(-4)}
                </a>
                <span>
                  {e.score} <span className="text-white/40">/ {max}</span>
                </span>
                <span className="text-white/60">
                  {e.done ? "Fully scored" : `${e.tested} of ${data.samples} tested`}
                </span>
              </li>
            ))}
          </ul>
          {!data.entries.length && <p className="mt-4 text-white/50">No submissions yet.</p>}

          <h2 className="mt-24 font-heading text-[clamp(32px,4vw,48px)] font-light tracking-[-0.02em]">
            Enter a model
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              "Train a detector with 21 inputs and 2 outputs (caution, scam), and compile it to gates.",
              "Tape it out on the Krisis processor so you own the circuit.",
              "Call submit(id) on the market contract.",
              "Call benchmark(id, 40) until every sample is scored. Anyone can push it along.",
            ].map((step, i) => (
              <li key={step} className="rounded-2xl border border-white/10 p-6">
                <span className="font-heading text-[40px] leading-none font-light text-white/40">
                  {i + 1}
                </span>
                <p className="mt-6 text-[15px] leading-relaxed text-white/75">{step}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-white/45">
            Market contract{" "}
            <a
              className="underline underline-offset-4 hover:text-white"
              href={explorer("address", deployment.market)}
            >
              {deployment.market}
            </a>
          </p>
        </>
      )}
    </>
  );
}
