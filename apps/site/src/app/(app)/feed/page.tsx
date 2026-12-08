"use client";

import { PageHead, ScanLine, Status } from "@/components/PageHead";
import { TokenName } from "@/components/TokenName";
import { Verdict } from "@/components/Verdict";
import { explorer } from "@/lib/chain";
import { decisions } from "@/lib/events";
import { useScan } from "@/lib/useLoad";

export default function FeedPage() {
  const { data, progress, done, error } = useScan(decisions);
  return (
    <>
      <PageHead lead="Every verdict," scan="as it happened.">
        Each row is a Decision event the guard wrote onchain. Newest first, one row per token.
      </PageHead>
      {!data && <Status error={error} loading="Reading Decision events from X Layer." />}
      {data && error && <Status error={error} loading="" />}
      {done && !data?.length && <p className="text-white/50">No tokens have been judged yet.</p>}
      {data && data.length > 0 && (
        <ul className="border-t border-white/10">
          {data.map((d) => (
            <li
              key={d.token}
              className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b border-white/10 py-5 sm:grid-cols-[1.6fr_1fr_0.6fr_0.8fr_auto]"
            >
              <span className="min-w-0 truncate text-[17px]">
                <TokenName address={d.token} />
              </span>
              <span>
                <Verdict report={d} />
                {d.flagged && (
                  <span className="ml-3 rounded-md bg-white/[0.08] px-2 py-1 text-xs text-white/70">
                    deployer flagged
                  </span>
                )}
              </span>
              <span className="text-sm text-white/50">Model #{d.detectorId.toString()}</span>
              <a
                className="text-sm text-white/50 underline decoration-white/20 underline-offset-4 hover:text-white"
                href={explorer("tx", d.tx)}
              >
                Block {d.block.toLocaleString("en")}
              </a>
              <a
                className="justify-self-end rounded-full border border-white/25 px-4 py-1.5 text-sm hover:border-white"
                href={`/check?token=${d.token}`}
              >
                Open
              </a>
            </li>
          ))}
        </ul>
      )}
      <ScanLine progress={progress} done={done} />
    </>
  );
}
