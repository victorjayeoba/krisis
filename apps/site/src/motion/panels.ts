import gsap from "gsap";
import data from "../lib/generated/data.json";
import { reveal } from "./reveal";

// Krisis section visuals, in place of the saved page's tax-product Rive files.
// Each panel is plain DOM sized in container units, so it fills whatever slot it lands in.

const GREEN = "#99ff4b";
const RED = "#ff6b5e";
const AMBER = "#f2b84b";
const { manifest } = data;
const TOKEN = "0x4c41…881a";

type Panel = (el: HTMLElement) => gsap.core.Timeline;

const frame = (bg: string, html: string) =>
  `<div class="absolute inset-0 overflow-hidden text-white [container-type:size]" style="background:${bg};font-variant-numeric:tabular-nums">${html}</div>`;

const scan = (text: string, color: string) =>
  `<span class="relative inline-block" style="color:${color}"><span data-reveal-text class="whitespace-pre">${[
    ...text,
  ]
    .map((c) => `<span data-reveal-char style="opacity:0">${c}</span>`)
    .join(
      "",
    )}</span><span data-reveal-overlay class="pointer-events-none absolute top-0 left-0" style="bottom:-8%"><canvas data-reveal-canvas class="block h-full w-full"></canvas></span></span>`;

const $ = (el: HTMLElement, s: string) => [...el.querySelectorAll<HTMLElement>(s)];

// 0. Token Checker: a token walks through the five checks, then the verdict scans in.
const checker: Panel = (el) => {
  const steps = ["Read code", "Test buy", "Test sell", "Deployer", "Verdict"];
  el.innerHTML = frame(
    "#2c3a0e",
    `<div class="flex justify-between px-[5cqw] pt-[5cqw] text-[2.9cqw] text-white/55">${steps
      .map(
        (s) =>
          `<span data-step class="flex items-center gap-[1.4cqw]"><i class="block size-[1.6cqw] rounded-full bg-white/25"></i>${s}</span>`,
      )
      .join("")}</div>
    <div class="absolute inset-x-[10cqw] top-[24cqh] rounded-[3cqw] bg-black/25 p-[5cqw]">
      <p class="text-[3cqw] text-white/50">Checking</p>
      <p data-addr class="mt-[1cqw] font-mono text-[4.4cqw]"></p>
      <p data-verdict class="mt-[5cqw] font-heading text-[13cqw] leading-none font-light">${scan("Scam.", RED)}</p>
      <p data-why class="mt-[3cqw] text-[3cqw] text-white/60" style="opacity:0">Bought in a test trade. Could not sell it back.</p>
    </div>`,
  );
  const dots = $(el, "[data-step] i");
  const labels = $(el, "[data-step]");
  const addr = el.querySelector<HTMLElement>("[data-addr]")!;
  const verdict = el.querySelector<HTMLElement>("[data-verdict]")!;
  const typed = { n: 0 };
  const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.5 });
  tl.set(dots, { background: "rgba(255,255,255,.25)" })
    .set(labels, { color: "rgba(255,255,255,.55)" })
    .set($(el, "[data-reveal-char]"), { opacity: 0 })
    .set(el.querySelector("[data-why]"), { opacity: 0 })
    .to(typed, {
      n: TOKEN.length,
      duration: 0.8,
      ease: "none",
      onUpdate: () => (addr.textContent = TOKEN.slice(0, Math.round(typed.n))),
    });
  dots.forEach((d, i) =>
    tl
      .to(d, { background: i === 2 ? RED : GREEN, duration: 0.2 }, `+=${i ? 0.45 : 0.2}`)
      .to(labels[i], { color: "#fff", duration: 0.2 }, "<"),
  );
  return tl
    .call(() => void reveal(verdict, 0.7))
    .to(el.querySelector("[data-why]"), { opacity: 1, duration: 0.4 }, "+=0.6")
    .to({}, { duration: 2.5 });
};

// 1. Sell Test: buy, sell and tax rows land one by one, the sell row fails.
const sellTest: Panel = (el) => {
  const rows = [
    ["Test buy", "0.0001 OKB", "Worked", GREEN],
    ["Test sell", "All of it", "Reverted", RED],
    ["Buy tax", "Read from the trade", "0%", GREEN],
    ["Result", "Can buy, can't sell", "Trapped", RED],
  ];
  el.innerHTML = frame(
    "#121412",
    `<div class="absolute inset-x-[9cqw] top-1/2 -translate-y-1/2 space-y-[2.4cqw]">${rows
      .map(
        ([a, b, c, color]) =>
          `<div data-row class="flex items-center justify-between rounded-[2cqw] border border-white/10 bg-white/[0.04] px-[4cqw] py-[3.2cqw] text-[3.4cqw]" style="opacity:0"><span>${a}<span class="ml-[2cqw] text-white/40">${b}</span></span><span style="color:${color}">${c}</span></div>`,
      )
      .join("")}</div>`,
  );
  const items = $(el, "[data-row]");
  return gsap
    .timeline({ repeat: -1, repeatDelay: 1.2 })
    .set(items, { opacity: 0, y: 12 })
    .to(items, { opacity: 1, y: 0, duration: 0.45, stagger: 0.7, ease: "power2.out" })
    .to({}, { duration: 2.8 });
};

// 2. Verdict: C4's inputs fill in, then its two output bits switch on.
const verdicts: Panel = (el) => {
  const ins = ["model caution", "model scam", "deployer marked", "bought", "sold", "tax ≥ 50%"];
  const on = [1, 0, 1, 1, 0, 0];
  const pin = (label: string, right = false) =>
    `<div class="flex items-center gap-[2cqw] ${right ? "" : "justify-end"}">${right ? "" : `<span class="text-white/55">${label}</span>`}<i data-pin class="block size-[2.6cqw] border border-white/40"></i>${right ? `<span>${label}</span>` : ""}</div>`;
  el.innerHTML = frame(
    "#151715",
    `<div class="absolute inset-0 flex items-center justify-center gap-[3cqw] text-[3.1cqw]">
      <div data-in class="space-y-[2.2cqw]">${ins.map((l) => pin(l)).join("")}</div>
      <div class="flex h-[52cqh] w-[22cqw] flex-col items-center justify-center rounded-[1cqw] border border-white/70"><span class="font-heading text-[9cqw] font-light leading-none">C4</span><span class="mt-[1.4cqw] text-white/50">${manifest.c4.nands} gates</span></div>
      <div data-out class="space-y-[5cqw]">${pin("caution", true)}${pin("scam", true)}</div>
    </div>
    <p data-bits class="absolute inset-x-0 bottom-[7cqh] text-center text-[3cqw] text-white/50" style="opacity:0">Two bits any contract can read: <span style="color:${GREEN}">11</span></p>`,
  );
  const inPins = $(el, "[data-in] [data-pin]");
  const outPins = $(el, "[data-out] [data-pin]");
  const tl = gsap
    .timeline({ repeat: -1, repeatDelay: 1.2 })
    .set([...inPins, ...outPins], { background: "transparent" })
    .set(el.querySelector("[data-bits]"), { opacity: 0 });
  inPins.forEach((p, i) =>
    tl.to(p, { background: on[i] ? "#fff" : "transparent", duration: 0.15 }, `+=0.25`),
  );
  return tl
    .to(outPins[0], { background: AMBER, duration: 0.2 }, "+=0.4")
    .to(outPins[1], { background: RED, duration: 0.2 }, "+=0.3")
    .to(el.querySelector("[data-bits]"), { opacity: 1, duration: 0.4 })
    .to({}, { duration: 2.5 });
};

// 3. Live Alerts: TapeSend messages drop into the inbox.
const liveAlerts: Panel = (el) => {
  const msgs = [
    ["0x4c41…881a", "Bought in a test trade, could not sell it back."],
    ["0xd44a…220a", "Its deployer was already marked for a scam."],
  ];
  el.innerHTML = frame(
    "#121412",
    `<p class="px-[6cqw] pt-[6cqw] text-[2.8cqw] text-white/45">TapeSend inbox</p>
    <div class="absolute inset-x-[6cqw] top-[16cqh] space-y-[2cqw]">${msgs
      .map(
        ([t, why], i) =>
          `<div data-msg class="rounded-[2.4cqw] bg-white/[0.05] p-[3.6cqw]" style="opacity:0"><div class="flex justify-between text-[2.6cqw] text-white/40"><span>Message ${msgs.length - 1 - i}</span><span>just now</span></div><p class="mt-[1.4cqw] text-[3.4cqw]">Scam token <span class="font-mono">${t}</span></p><p class="mt-[0.8cqw] text-[2.8cqw] text-white/55">${why}</p></div>`,
      )
      .join(
        "",
      )}<p data-wait class="pt-[2cqw] text-[2.8cqw] text-white/40">Listening for the next flag</p></div>`,
  );
  const items = $(el, "[data-msg]").reverse();
  gsap.to(el.querySelector("[data-wait]"), { opacity: 0.3, duration: 0.9, repeat: -1, yoyo: true });
  return gsap
    .timeline({ repeat: -1, repeatDelay: 1 })
    .set(items, { opacity: 0, y: -16 })
    .to(items, { opacity: 1, y: 0, duration: 0.5, stagger: 0.9, ease: "power2.out" })
    .to({}, { duration: 2.5 });
};

// 4. Model Market: a challenger's score climbs against the champion's.
const modelMarket: Panel = (el) => {
  const max = data.testRows * 2;
  const champ = data.deployment.seedScore;
  el.innerHTML = frame(
    "#121412",
    `<p class="px-[6cqw] pt-[6cqw] text-[2.8cqw] text-white/45">Scored onchain on ${max / 2} public samples</p>
    <div class="absolute inset-x-[6cqw] top-1/2 -translate-y-1/2 space-y-[6cqw] text-[3.4cqw]">
      ${[
        ["Circuit #2", "champion", champ],
        ["Your model", "challenger", 0],
      ]
        .map(
          ([name, role], i) =>
            `<div><div class="flex justify-between"><span>${name} <span class="text-white/40">${role}</span></span><span data-score="${i}">0</span></div><div class="mt-[2cqw] h-[2.2cqw] rounded-full bg-white/10"><div data-bar="${i}" class="h-full w-0 rounded-full" style="background:${i ? "#fff" : GREEN}"></div></div></div>`,
        )
        .join("")}
      <p data-note class="text-[2.8cqw] text-white/50" style="opacity:0">Beat ${champ} and the guard switches to your model.</p>
    </div>`,
  );
  const bar = (i: number) => el.querySelector(`[data-bar="${i}"]`);
  const score = (i: number) => el.querySelector(`[data-score="${i}"]`)!;
  const s = { a: 0, b: 0 };
  const draw = () => {
    score(0).textContent = `${Math.round(s.a)} / ${max}`;
    score(1).textContent = `${Math.round(s.b)} / ${max}`;
  };
  return gsap
    .timeline({ repeat: -1, repeatDelay: 1.2 })
    .set(s, { a: 0, b: 0, onComplete: draw })
    .set([bar(0), bar(1)], { width: 0 })
    .set(el.querySelector("[data-note]"), { opacity: 0 })
    .to(s, { a: champ, duration: 1, ease: "power2.out", onUpdate: draw })
    .to(bar(0), { width: `${(champ / max) * 100}%`, duration: 1, ease: "power2.out" }, "<")
    .to(s, { b: 742, duration: 1.8, ease: "power1.inOut", onUpdate: draw }, "+=0.3")
    .to(bar(1), { width: `${(742 / max) * 100}%`, duration: 1.8, ease: "power1.inOut" }, "<")
    .to(el.querySelector("[data-note]"), { opacity: 1, duration: 0.4 })
    .to({}, { duration: 2.5 });
};

// 5. Ternary Net: weights of -1, 0 and 1 flicker, then settle into the gate count.
const ternaryNet: Panel = (el) => {
  const cols = 21;
  const rows = 9;
  const cell = () => [-1, 0, 1][(Math.random() * 3) | 0];
  el.innerHTML = frame(
    "#121412",
    `<div class="absolute inset-x-[6cqw] top-[8cqh] grid gap-[0.8cqw] font-mono text-[2.6cqw]" style="grid-template-columns:repeat(${cols},1fr)">${Array.from(
      { length: cols * rows },
      () => `<span data-w class="text-center">0</span>`,
    ).join("")}</div>
    <div class="absolute inset-x-[6cqw] bottom-[8cqh] flex items-end justify-between">
      <p class="text-[3cqw] text-white/55">Weights −1, 0, 1<br/>compiled to NAND gates</p>
      <p class="font-heading text-[11cqw] leading-none font-light"><span data-gates>0</span> <span class="text-[3.4cqw] text-white/50">gates</span></p>
    </div>`,
  );
  const cells = $(el, "[data-w]");
  const paint = () =>
    cells.forEach((c) => {
      const v = cell();
      c.textContent = v < 0 ? "−1" : String(v);
      c.style.color = v > 0 ? GREEN : v < 0 ? RED : "rgba(255,255,255,.2)";
    });
  const g = { n: 0 };
  const gates = el.querySelector("[data-gates]")!;
  const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.5 }).set(g, { n: 0 });
  for (let i = 0; i < 8; i++) tl.call(paint, [], i * 0.18);
  return tl
    .to(g, {
      n: manifest.c2.nands,
      duration: 1.4,
      ease: "power2.out",
      onUpdate: () => (gates.textContent = Math.round(g.n).toLocaleString("en")),
    })
    .to({}, { duration: 2.5 });
};

// 6. Four circuits: a pulse runs C1 to C4 along the wire, lighting each chip.
const circuits: Panel = (el) => {
  const chips = [
    ["C1", "Encoder", manifest.c1.nands],
    ["C2", "Detector", manifest.c2.nands],
    ["C3", "Deployer mark", manifest.c3.nands + manifest.c3.latches],
    ["C4", "Verdict", manifest.c4.nands],
  ];
  el.innerHTML = frame(
    "#121412",
    `<div class="absolute inset-x-[5cqw] top-1/2 h-px -translate-y-1/2 bg-white/20"><div data-pulse class="absolute -top-[0.6cqw] size-[1.6cqw] rounded-full" style="background:${GREEN}"></div></div>
    <div class="absolute inset-x-[5cqw] top-1/2 flex -translate-y-1/2 justify-between">${chips
      .map(
        ([c, n, g]) =>
          `<div data-chip class="w-[19cqw] rounded-[1cqw] border border-white/30 bg-[#121412] py-[4cqw] text-center"><p class="font-heading text-[7cqw] leading-none font-light">${c}</p><p class="mt-[1.4cqw] text-[2.6cqw]">${n}</p><p class="mt-[0.6cqw] text-[2.4cqw] text-white/45">${Number(g).toLocaleString("en")} gates</p></div>`,
      )
      .join("")}</div>
    <p class="absolute inset-x-0 bottom-[8cqh] text-center text-[2.8cqw] text-white/50">All four run on the Krisis TapeOut processor</p>`,
  );
  const boxes = $(el, "[data-chip]");
  const pulse = el.querySelector("[data-pulse]");
  const tl = gsap
    .timeline({ repeat: -1, repeatDelay: 0.8 })
    .set(boxes, { borderColor: "rgba(255,255,255,.3)" })
    .set(pulse, { left: "0%" });
  boxes.forEach((b, i) =>
    tl
      .to(pulse, { left: `${(i / 3) * 100}%`, duration: i ? 0.6 : 0.01, ease: "none" })
      .to(b, { borderColor: i === 3 ? RED : GREEN, duration: 0.2 }),
  );
  return tl.to({}, { duration: 2 });
};

const PANELS = [checker, sellTest, verdicts, liveAlerts, modelMarket, ternaryNet, circuits];

export function panels(canvases: HTMLCanvasElement[]) {
  const stops = canvases.slice(0, PANELS.length).map((canvas, i) => {
    canvas.style.display = "none";
    if (getComputedStyle(canvas.parentElement!).position === "static")
      canvas.parentElement!.style.position = "relative";
    const el = document.createElement("div");
    el.className = "absolute inset-0";
    el.setAttribute("aria-hidden", "true");
    canvas.parentElement!.append(el);
    const tl = PANELS[i](el).pause();
    const seen = new IntersectionObserver(([e]) => (e.isIntersecting ? tl.play() : tl.pause()));
    seen.observe(el);
    return () => {
      seen.disconnect();
      tl.kill();
      el.remove();
      canvas.style.display = "";
    };
  });
  return () => stops.forEach((stop) => stop());
}
