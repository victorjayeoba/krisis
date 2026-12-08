"use client";

import { PageHead, ScanLine, Status } from "@/components/PageHead";
import { deployment, explorer, HUB } from "@/lib/chain";
import { alerts } from "@/lib/events";
import { useScan } from "@/lib/useLoad";

export default function AlertsPage() {
  const { data, progress, done, error } = useScan(alerts);
  return (
    <>
      <PageHead lead="Scam alerts," scan="posted onchain.">
        When a token is flagged, the guard sends a public message through TapeSend. Any wallet or
        bot can read this inbox without trusting us.
        <span className="mt-3 block text-sm text-white/40">
          Hub{" "}
          <a className="underline underline-offset-4" href={explorer("address", HUB)}>
            {HUB.slice(0, 10)}
          </a>
          , inbox <code className="break-all">{deployment.alertInbox}</code>
        </span>
      </PageHead>
      {!data && <Status error={error} loading="Reading the TapeSend inbox." />}
      {data && error && <Status error={error} loading="" />}
      {done && !data?.length && (
        <p className="text-white/50">No alerts yet. Nothing has been flagged.</p>
      )}
      <ol className="grid gap-4">
        {data?.map((a) => (
          <li key={a.tx + a.index} className="rounded-[28px] bg-white/[0.04] p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-3 text-sm text-white/45">
              <span>Message {a.index.toString()}</span>
              <a
                className="underline decoration-white/20 underline-offset-4 hover:text-white"
                href={explorer("tx", a.tx)}
              >
                Block {a.block.toLocaleString("en")}
              </a>
            </div>
            <p className="mt-3 font-heading text-[26px] leading-tight font-light wrap-anywhere">
              {a.subject}
            </p>
            <p className="mt-3 text-[15px] leading-relaxed wrap-anywhere whitespace-pre-line text-white/60">
              {a.body}
            </p>
          </li>
        ))}
      </ol>
      <ScanLine progress={progress} done={done} />
    </>
  );
}
