"use client";

import { useEffect, useState } from "react";
import { isAddress, type Address } from "viem";
import { Chip } from "@/components/Chip";
import { Scan } from "@/components/Scan";
import { TokenName } from "@/components/TokenName";
import { TONE, WORD } from "@/components/Verdict";
import { deployment, manifest, WOKB } from "@/lib/chain";
import {
  circuitPins,
  features,
  reasons,
  replay,
  runCheck,
  verdictOf,
  type Report,
} from "@/lib/report";

const USDT0 = "0x779Ded0c9e1022225f8E0630b35a9b54bE713736";

// The chip drawing reads these, so it renders light on dark here.
const DARK_CHIP = {
  "--color-sheet": "#0d0e0d",
  "--color-paper": "#0d0e0d",
  "--color-ink": "#ffffff",
  "--color-pin": "rgba(255,255,255,0.35)",
  "--color-muted": "rgba(255,255,255,0.5)",
  "--color-scam": TONE.scam,
  "--color-risky": TONE.risky,
} as React.CSSProperties;

export default function CheckPage() {
  const [input, setInput] = useState("");
  const [creator, setCreator] = useState("");
  const [nonce, setNonce] = useState("");
  const [token, setToken] = useState<Address>();
  const [report, setReport] = useState<Report>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function check(addr: string) {
    setError("");
    setReport(undefined);
    if (!isAddress(addr))
      return setError("That isn't an address. It starts with 0x and has 40 more characters.");
    if (creator && (!isAddress(creator) || !/^\d+$/.test(nonce)))
      return setError(
        "To prove the deployer, give their address and the nonce they deployed the token at.",
      );
    setBusy(true);
    setToken(addr);
    history.replaceState(null, "", `?token=${addr}`);
    try {
      setReport(
        await runCheck(
          addr,
          creator ? (creator as Address) : undefined,
          creator ? BigInt(nonce) : undefined,
        ),
      );
    } catch (e) {
      setError(
        String((e as Error).message).includes("NotCreator")
          ? "That deployer and nonce don't produce this token's address, so the proof was rejected."
          : "The check didn't finish. The RPC may be busy, so try again in a moment.",
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const t = new URLSearchParams(location.search).get("token");
    if (t) {
      setInput(t);
      check(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <section className="max-w-[860px]">
        <h1 className="font-heading text-[clamp(44px,7vw,88px)] leading-[1.02] font-light tracking-[-0.02em]">
          Check a token <br />
          <Scan text="before you buy it." delay={0.3} />
        </h1>
        <p className="mt-6 max-w-[520px] text-[17px] leading-relaxed text-white/60">
          Krisis reads the token&apos;s code, test trades it, and asks a neural net that runs as a
          chip on X Layer. Anyone can replay the verdict and get the same answer.
        </p>
        <form
          className="mt-10 flex max-w-[640px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] p-1.5 focus-within:border-white/40"
          onSubmit={(e) => {
            e.preventDefault();
            check(input.trim());
          }}
        >
          <label htmlFor="token" className="sr-only">
            Token address
          </label>
          <input
            id="token"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Token address, 0x…"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-[15px] text-white outline-none placeholder:text-white/35"
          />
          <button
            disabled={busy}
            className="rounded-full bg-white px-5 py-2.5 text-[15px] font-medium text-[#0d0e0d] transition-transform active:scale-97 disabled:opacity-60"
          >
            {busy ? "Checking" : "Check token"}
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 pl-5 text-sm text-white/50">
          <span>Try</span>
          {[
            ["USD₮0", USDT0],
            ["WOKB", WOKB],
            // From docs/BACKTEST.md: a rug the model called at launch, a honeypot, a live token.
            ["A rug", "0xbc0bf6bae45c4235ebc0e5725764790a1f271111"],
            ["A honeypot", "0x13e69129a41f59a17103aa29ce2fbce72ecd7999"],
            ["A live launch", "0x5f1f052a6c1430280e403356a1621e99fdce7777"],
          ].map(([l, a]) => (
            <button
              key={a}
              className="underline decoration-white/25 underline-offset-4 hover:text-white"
              onClick={() => (setInput(a), check(a))}
            >
              {l}
            </button>
          ))}
          <a
            className="underline decoration-white/25 underline-offset-4 hover:text-white"
            href="/feed"
          >
            a token from the feed
          </a>
        </div>
        <details className="mt-5 pl-5 text-sm">
          <summary className="cursor-pointer text-white/50 hover:text-white">
            I know who deployed it
          </summary>
          <p className="mt-2 max-w-[480px] text-white/50">
            Krisis recomputes the token&apos;s address from the deployer and their nonce. If it
            matches, a scammer who renounced ownership is still caught.
          </p>
          <div className="mt-3 flex max-w-[520px] gap-2">
            <input
              aria-label="Deployer address"
              value={creator}
              onChange={(e) => setCreator(e.target.value.trim())}
              placeholder="Deployer 0x…"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-transparent px-3 py-2 text-white outline-none placeholder:text-white/35 focus:border-white/40"
            />
            <input
              aria-label="Deployer nonce"
              value={nonce}
              onChange={(e) => setNonce(e.target.value.trim())}
              placeholder="Nonce"
              inputMode="numeric"
              className="w-24 rounded-lg border border-white/15 bg-transparent px-3 py-2 text-white outline-none placeholder:text-white/35 focus:border-white/40"
            />
          </div>
        </details>
        {error && (
          <p role="alert" className="mt-5 pl-5" style={{ color: TONE.scam }}>
            {error}
          </p>
        )}
      </section>

      {busy && (
        <p className="mt-16 text-white/50">
          Running the token through four circuits on the processor.
        </p>
      )}
      {report && token && <Result key={token} token={token} report={report} />}
    </>
  );
}

function Result({ token, report: r }: { token: Address; report: Report }) {
  const pins = circuitPins(r);
  const v = verdictOf(r);
  const why = r.codeSize === 0 ? ["There is no contract at this address."] : reasons(r);
  const can = features(r);
  return (
    <section aria-live="polite" className="mt-20 border-t border-white/10 pt-12">
      <div className="grid gap-12 lg:grid-cols-[1fr_1fr]">
        <div>
          <p
            className="font-heading text-[clamp(72px,12vw,148px)] leading-[0.9] font-light tracking-[-0.03em]"
            style={{ color: TONE[v] }}
          >
            <Scan text={`${WORD[v]}.`} />
          </p>
          <p className="mt-5 text-lg">
            <TokenName address={token} />
          </p>
          {v === "risky" && (
            <p className="mt-3 text-[15px] text-white/60">
              Caution is a warning, not a block. Only a scam verdict stops a swap.
            </p>
          )}
          <ul className="mt-8 space-y-3 text-[17px] leading-snug text-white/85">
            {why.map((w) => (
              <li key={w} className="border-l border-white/25 pl-4">
                {w}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[28px] bg-white/[0.04] p-7">
          <h2 className="font-heading text-[28px] font-light">What its code can do</h2>
          {can.length ? (
            <ul className="mt-5 flex flex-wrap gap-2">
              {can.map((c) => (
                <li key={c} className="rounded-md bg-white/[0.08] px-2.5 py-1.5 text-sm">
                  {c}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-white/50">None of the 18 patterns Krisis looks for.</p>
          )}
          <p className="mt-6 text-sm text-white/50">
            Code size {r.codeSize.toLocaleString("en")} bytes. Test trade with 0.0001 OKB:{" "}
            {r.noPool
              ? "no pool"
              : `buy ${r.trade.bought ? "worked" : "failed"}, sell ${r.trade.sold ? "worked" : "failed"}`}
            .
          </p>
        </div>
      </div>

      <h2 className="mt-24 font-heading text-[clamp(32px,4vw,48px)] font-light tracking-[-0.02em]">
        How the chip decided
      </h2>
      <p className="mt-3 max-w-[620px] text-white/60">
        The bits each circuit read and wrote for this token. Filled pins are 1. C1 turns raw numbers
        into thresholds, C2 is the trained detector, C3 remembers flagged deployers, and C4 makes
        the call.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-2" style={DARK_CHIP}>
        {[
          <Chip
            key="c1"
            code="C1"
            name="Encoder"
            id={deployment.c1}
            gates={manifest.c1.nands}
            {...pins.c1}
          />,
          <Chip
            key="c2"
            code="C2"
            name="Detector"
            id={deployment.c2}
            gates={manifest.c2.nands}
            {...pins.c2}
          />,
          <Chip
            key="c3"
            code="C3"
            name="Deployer mark"
            id={deployment.c3}
            gates={manifest.c3.nands + manifest.c3.latches}
            {...pins.c3}
            note="A latch. Once a deployer is flagged it stays 1 for every token they launch."
          />,
          <Chip
            key="c4"
            code="C4"
            name="Verdict"
            id={deployment.c4}
            gates={manifest.c4.nands}
            {...pins.c4}
          />,
        ].map((chip) => (
          <div key={chip.key} className="rounded-[28px] bg-white/[0.04] p-6">
            {chip}
          </div>
        ))}
      </div>
      <Replay report={r} />
    </section>
  );
}

function Replay({ report }: { report: Report }) {
  const [out, setOut] = useState<Awaited<ReturnType<typeof replay>>>();
  const [busy, setBusy] = useState(false);
  const p = circuitPins(report);
  const expect = {
    c1: p.c1.outputs.reduce((a, o, i) => a + (o.on ? 2 ** i : 0), 0),
    c2: p.c2.outputs.reduce((a, o, i) => a + (o.on ? 2 ** i : 0), 0),
    c4: p.c4.outputs.reduce((a, o, i) => a + (o.on ? 2 ** i : 0), 0),
  };
  const val = (hex: string) =>
    hex.length > 2 ? parseInt(hex.slice(2).match(/../g)!.reverse().join(""), 16) : 0;
  return (
    <div className="mt-4 rounded-2xl border border-white/10 p-7">
      <h3 className="font-heading text-[28px] font-light">Replay it yourself</h3>
      <p className="mt-2 max-w-[620px] text-sm text-white/60">
        Sends these exact input bits straight to the processor&apos;s eval function, with no Krisis
        contract in between.
      </p>
      <button
        onClick={async () => {
          setBusy(true);
          setOut(await replay(report).finally(() => setBusy(false)));
        }}
        className="mt-5 rounded-full border border-white/30 px-5 py-2.5 text-sm font-medium hover:border-white"
      >
        {busy ? "Asking the processor" : "Replay on the processor"}
      </button>
      {out && (
        <table className="mt-5 text-sm">
          <tbody>
            {(["c1", "c2", "c4"] as const).map((k) => (
              <tr key={k}>
                <td className="py-1 pr-5 font-medium">{k.toUpperCase()}</td>
                <td className="py-1 pr-5 text-white/60">processor returned {out[k]}</td>
                <td style={{ color: val(out[k]) === expect[k] ? TONE.clear : TONE.scam }}>
                  {val(out[k]) === expect[k] ? "matches the verdict" : "does not match"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
