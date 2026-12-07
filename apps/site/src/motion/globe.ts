import gsap from "gsap";
import type { Address } from "viem";
import { client, erc20Abi } from "@/lib/chain";
import { decisions } from "@/lib/events";
import { runCheck, verdictOf, type Report } from "@/lib/report";
import { TONE, WORD } from "@/components/Verdict";

const GREEN = [153, 255, 75];
const TILT = -0.42;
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

  const holder = figure.parentElement!;
  const cards = [
    card(holder, "left-[3%] top-[48%] md:left-[14%]"),
    card(holder, "right-[3%] top-[64%] md:right-[14%]"),
  ];
  const show = gsap
    .timeline({ delay: 4 })
    .from(cards, { opacity: 0, y: 16, duration: 0.8, stagger: 0.4, ease: "power2.out" })
    .to(cards, { y: -6, duration: 2.6, yoyo: true, repeat: -1, ease: "sine.inOut", stagger: 1.3 });
  fill(cards);

  return () => {
    intro.kill();
    show.kill();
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

function card(holder: HTMLElement, place: string) {
  const el = document.createElement("div");
  el.className = `absolute ${place} z-2 w-[46%] max-w-[260px] rounded-[10px] border border-white/15 bg-[#0d0e0d]/75 px-3 py-2.5 text-[10px] text-white backdrop-blur-sm sm:text-[12px]`;
  el.innerHTML = row("Checking a token…", "", "");
  holder.append(el);
  return el;
}

function row(title: string, sell: string, verdict: string, tone = "#ffffff") {
  return `<p class="flex items-center gap-2 truncate"><span class="size-2 shrink-0 rounded-full" style="background:${tone}"></span>${title}</p>
    <p class="mt-2 flex justify-between text-white/50">Sell test:<span class="text-white">${sell}</span></p>
    <p class="mt-1 flex items-center justify-between text-white/50">Verdict:${verdict ? `<span class="rounded-[4px] px-1.5 py-0.5" style="color:${tone};background:${tone}1f">${verdict}</span>` : ""}</p>`;
}

async function fill(cards: HTMLElement[]) {
  const flagged = await decisions()
    .then((d) => d.find((x) => x.flagged)?.token)
    .catch(() => undefined);
  const tokens = [flagged, USDT0];
  await Promise.all(
    cards.map(async (el, i) => {
      const token = tokens[i];
      if (!token) return void (el.innerHTML = row("No flagged token yet", "", ""));
      try {
        const [r, symbol] = await Promise.all([
          runCheck(token),
          client
            .readContract({ address: token, abi: erc20Abi, functionName: "symbol" })
            .catch(() => ""),
        ]);
        const v = verdictOf(r);
        el.innerHTML = row(
          `${symbol ? `${symbol}: ` : ""}${short(token)}`,
          sellText(r),
          WORD[v],
          TONE[v],
        );
      } catch {
        el.innerHTML = row(short(token), "Unavailable", "");
      }
    }),
  );
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

function sellText(r: Report) {
  if (r.noPool) return "No pool";
  if (r.trade.bought && !r.trade.sold) return "Can't sell";
  return `Sold, ${(Number(r.trade.sellTaxBps) / 100).toFixed(1)}% tax`;
}
