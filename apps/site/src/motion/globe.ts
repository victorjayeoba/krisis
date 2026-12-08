import gsap from "gsap";
import type { Address } from "viem";
import { client, erc20Abi, WOKB } from "@/lib/chain";
import { decisions } from "@/lib/events";
import { runCheck, verdictOf, type Report } from "@/lib/report";
import { TONE, WORD } from "@/components/Verdict";

const GREEN = [153, 255, 75];
const TILT = -0.42;
const SLOTS = 3;
const STEP = 2.8;
const USDT0: Address = "0x779Ded0c9e1022225f8E0630b35a9b54bE713736";

// The hero globe: a rotating dome of pins, one per checked token, with two live verdict cards.
export function globe(figure: HTMLElement) {
  const canvas = figure.querySelector("canvas")!;
  const ctx = canvas.getContext("2d")!;
  const pins = sphere(1600);
  const state = { grow: 0, spin: 0 };

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
  };
  size();

  const draw = (time: number) => {
    const { width: w, height: h } = canvas;
    const r = Math.min(w * 0.3, h * 0.95);
    const cx = w / 2;
    const cy = h * 0.24 + r;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = Math.max(1, w / 900);
    state.spin += 0.0012;
    const cosA = Math.cos(state.spin),
      sinA = Math.sin(state.spin);
    const cosT = Math.cos(TILT),
      sinT = Math.sin(TILT);
    for (const p of pins) {
      const x = p.x * cosA + p.z * sinA;
      const z0 = -p.x * sinA + p.z * cosA;
      const y = p.y * cosT - z0 * sinT;
      const z = p.y * sinT + z0 * cosT;
      if (z < 0) continue;
      const len = 1 + state.grow * p.len * (0.75 + 0.25 * Math.sin(time * 1.6 + p.phase));
      const a = (0.3 + 0.7 * z) * state.grow;
      const sx = cx + x * r,
        sy = cy - y * r;
      const ex = cx + x * r * len,
        ey = cy - y * r * len;
      ctx.strokeStyle = `rgba(${GREEN},${a})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.fillStyle = `rgba(${GREEN},${a})`;
      ctx.fillRect(ex - ctx.lineWidth, ey - ctx.lineWidth, ctx.lineWidth * 2, ctx.lineWidth * 2);
    }
  };

  const tick = (time: number) => draw(time);
  const intro = gsap.to(state, { grow: 1, duration: 2.4, delay: 2.4, ease: "power2.out" });
  const seen = new IntersectionObserver(([e]) =>
    e.isIntersecting ? gsap.ticker.add(tick) : gsap.ticker.remove(tick),
  );
  seen.observe(canvas);
  window.addEventListener("resize", size);

  // Cards ride a conveyor across the dome like the original: in blurred on the left, sharp
  // over the middle, out on the right. One enters every STEP seconds with the next token.
  const holder = figure.parentElement!;
  const items = [row("Checking a token…", "", "")];
  let next = 0;
  load(items);
  const cards = Array.from({ length: SLOTS }, () => card(holder));
  const show = cards.map((el, i) =>
    gsap
      .timeline({ delay: 3.6 + i * STEP, repeat: -1 })
      .call(() => void (el.innerHTML = items[next++ % items.length]))
      .fromTo(
        el,
        { left: "8%", top: "34%", opacity: 0, scale: 0.92, filter: "blur(10px)" },
        {
          keyframes: {
            "18%": { left: "24%", top: "52%", opacity: 1, scale: 1, filter: "blur(0px)" },
            "50%": { left: "50%", top: "60%" },
            "80%": { left: "76%", top: "44%", opacity: 1, filter: "blur(1px)" },
            "100%": { left: "88%", top: "30%", opacity: 0, scale: 0.94, filter: "blur(10px)" },
            easeEach: "sine.inOut",
          },
          duration: STEP * (SLOTS - 1),
          ease: "none",
        },
      )
      .to({}, { duration: STEP }),
  );

  return () => {
    intro.kill();
    show.forEach((t) => t.kill());
    seen.disconnect();
    gsap.ticker.remove(tick);
    window.removeEventListener("resize", size);
    cards.forEach((c) => c.remove());
  };
}

// Even points on a sphere, each with its own pin length so the dome reads as data, not a grid.
function sphere(n: number) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (i / (n - 1)) * 2;
    const ring = Math.sqrt(1 - y * y);
    const t = golden * i;
    const hot = Math.random() < 0.08;
    return {
      x: Math.cos(t) * ring,
      y,
      z: Math.sin(t) * ring,
      len: hot ? 0.06 + Math.random() * 0.06 : 0.025 + Math.random() * 0.03,
      phase: Math.random() * Math.PI * 2,
    };
  });
}

function card(holder: HTMLElement) {
  const el = document.createElement("div");
  el.className =
    "absolute z-2 w-[46%] max-w-[260px] -translate-1/2 rounded-[10px] border border-white/15 bg-[#1a1b1a]/80 px-3 py-2.5 text-[10px] text-white opacity-0 backdrop-blur-md sm:w-[18%] sm:min-w-[220px] sm:text-[12px]";
  holder.append(el);
  return el;
}

function row(title: string, sell: string, verdict: string, tone = "#ffffff") {
  return `<p class="flex items-center gap-2 truncate"><span class="size-2 shrink-0 rounded-full" style="background:${tone}"></span>${title}</p>
    <p class="mt-2 flex justify-between text-white/50">Sell test:<span class="text-white">${sell}</span></p>
    <p class="mt-1 flex items-center justify-between text-white/50">Verdict:${verdict ? `<span class="rounded-[4px] px-1.5 py-0.5" style="color:${tone};background:${tone}1f">${verdict}</span>` : ""}</p>`;
}

// Every token the guard has judged, plus two known-good ones, rendered once into card rows.
// Demo tokens from the backtest go first, so the cards show a scam, a clear and a no-pool verdict
// within seconds. Tokens from the feed follow once those are on screen.
const FIRST: Address[] = [
  "0xbc0bf6bae45c4235ebc0e5725764790a1f271111",
  "0x5f1f052a6c1430280e403356a1621e99fdce7777",
  "0x13e69129a41f59a17103aa29ce2fbce72ecd7999",
  USDT0,
  WOKB,
];

async function load(items: string[]) {
  let placeholder = true;
  const add = (card: string) => {
    if (placeholder) items.splice(0, items.length);
    placeholder = false;
    items.push(card);
  };
  await checkInPairs(FIRST, add);
  const judged = await decisions().catch(() => []);
  const seen = new Set(FIRST.map((t) => t.toLowerCase()));
  const more = judged.map((d) => d.token).filter((t) => !seen.has(t.toLowerCase()));
  await checkInPairs(more.slice(0, 5), add);
}

// Two at a time keeps the heavy check calls under the public RPC's rate limit.
async function checkInPairs(tokens: Address[], add: (card: string) => void) {
  for (let i = 0; i < tokens.length; i += 2) {
    const cards = await Promise.all(tokens.slice(i, i + 2).map(cardFor));
    cards.forEach((c) => c && add(c));
  }
}

async function cardFor(token: Address) {
  try {
    const [r, symbol] = await Promise.all([
      runCheck(token),
      client
        .readContract({ address: token, abi: erc20Abi, functionName: "symbol" })
        .catch(() => ""),
    ]);
    const v = verdictOf(r);
    return row(`${symbol ? `${symbol}: ` : ""}${short(token)}`, sellText(r), WORD[v], TONE[v]);
  } catch {
    return undefined;
  }
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

function sellText(r: Report) {
  if (r.noPool) return "No pool";
  if (r.trade.bought && !r.trade.sold) return "Can't sell";
  return `Sold, ${(Number(r.trade.sellTaxBps) / 100).toFixed(1)}% tax`;
}
