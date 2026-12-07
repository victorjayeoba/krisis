import gsap from "gsap";
import { reveal } from "./reveal";
import { playRive } from "./rive";

// Hero intro: "the world" scans in on white, black bars wipe the masthead to night, the pin
// field becomes a globe, then the word keeps cycling through countries.
export function hero(root: HTMLElement) {
  const masthead = root.querySelector<HTMLElement>("[data-masthead]");
  const h1 = masthead?.querySelector("h1");
  const figure = masthead?.querySelector<HTMLElement>("figure");
  if (!masthead || !h1 || !figure) return () => {};

  const words = [
    ...h1.querySelectorAll<HTMLElement>("span.absolute.inset-y-0.left-0.whitespace-nowrap"),
  ];
  const line = words[0]?.parentElement?.parentElement;
  const sizer = h1.querySelector<HTMLElement>(".invisible.grid");
  masthead.removeAttribute("data-dark");
  masthead.classList.remove("dark");
  const small = window.matchMedia("(max-width: 639px)").matches;
  const stopGlobe = playRive(
    figure.querySelector("canvas")!,
    small ? "b83481527732a861524af6e441274aaf08b726d0" : "fdf28b347b722bdc523b76df99ada48cd040bc01",
    true,
  );
  let i = 0;

  const show = (n: number) => {
    words.forEach((el, k) => gsap.set(el, { opacity: k === n ? 1 : 0 }));
    if (line && sizer) {
      const text = words[n].querySelector<HTMLElement>("[data-reveal-text]")!;
      line.style.transform = `translateX(${(sizer.offsetWidth - text.offsetWidth) / 2}px)`;
    }
    return reveal(words[n], 0.5 + words[n].querySelectorAll("[data-reveal-char]").length * 0.06);
  };

  const cycle = () => {
    const prev = words[i];
    i = (i + 1) % words.length;
    gsap.to(prev, { opacity: 0, duration: 0.25, onComplete: () => void show(i) });
  };

  const tl = gsap.timeline();
  tl.call(() => void show(0), [], 0.4)
    .add(wipe(masthead), 2.1)
    .call(() => (masthead.setAttribute("data-dark", ""), masthead.classList.add("dark")), [], 2.6);
  const loop = gsap.timeline({ delay: 4.6, repeat: -1 }).call(cycle).to({}, { duration: 3.2 });

  return () => {
    tl.kill();
    loop.kill();
    stopGlobe();
  };
}

// Black bars rise from the bottom, left first, thick at the base and thinning upward.
function wipe(masthead: HTMLElement) {
  const canvas = masthead.querySelector<HTMLCanvasElement>(":scope > canvas");
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return gsap.timeline();
  canvas.style.display = "block";
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const gap = 38;
  const cols = Math.ceil(w / gap) + 1;
  const state = { p: 0 };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#121212";
    for (let k = 0; k < cols; k++) {
      const t = gsap.utils.clamp(0, 1, state.p * 1.8 - (k / cols) * 0.8);
      const top = h * (1 - gsap.parseEase("power2.out")(t));
      const base = 3 + 22 * (1 - k / cols) * t;
      for (let s = 0; s < 5; s++) {
        const y0 = top + ((h - top) * s) / 5;
        const bw = Math.max(1, base * ((s + 1) / 5));
        ctx.fillRect(k * gap - bw / 2, y0, bw, h - y0);
      }
    }
  };
  return gsap
    .timeline()
    .to(state, { p: 1, duration: 1.3, ease: "none", onUpdate: draw })
    .to(canvas, { opacity: 0, duration: 0.6 }, 0.9)
    .set(canvas, { display: "none" });
}
