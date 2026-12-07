import gsap from "gsap";

const GREENS = ["#d6f66e", "#a9ec6a", "#6cdc6b", "#3fc463", "#e4f9df"];
const BAND = 46;

// The page's text reveal: a band of green scanlines sweeps left to right and the letters
// switch on behind it. Works on any element holding [data-reveal-char] + [data-reveal-canvas].
export function reveal(el: Element, duration = 0.9) {
  const chars = [...el.querySelectorAll<HTMLElement>("[data-reveal-char]")];
  const text = el.querySelector<HTMLElement>("[data-reveal-text]");
  const overlay = el.querySelector<HTMLElement>("[data-reveal-overlay]");
  const canvas = el.querySelector<HTMLCanvasElement>("[data-reveal-canvas]");
  const ctx = canvas?.getContext("2d");
  if (!text || !overlay || !canvas || !ctx) return gsap.to({}, { duration: 0 });

  const width = text.offsetWidth;
  overlay.style.width = `${width}px`;
  const height = overlay.offsetHeight;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.ceil(width * dpr);
  canvas.height = Math.ceil(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const left = text.getBoundingClientRect().left;
  const centers = chars.map((c) => {
    const r = c.getBoundingClientRect();
    return r.left - left + r.width / 2;
  });
  chars.forEach((c) => (c.style.opacity = "0"));

  const state = { front: 0 };
  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    chars.forEach((c, i) => (c.style.opacity = centers[i] < state.front - BAND * 0.35 ? "1" : "0"));
    for (let x = state.front - BAND; x < state.front; x += 3) {
      if (x < 0 || x > width) continue;
      const t = (x - (state.front - BAND)) / BAND;
      const h = height * (0.35 + 0.65 * Math.random()) * (0.4 + 0.6 * t);
      ctx.fillStyle = GREENS[(Math.random() * GREENS.length) | 0];
      ctx.globalAlpha = 0.25 + 0.75 * t;
      ctx.fillRect(x, height - h, Math.random() < 0.3 ? 2 : 1, h);
    }
  };

  return gsap.to(state, { front: width + BAND, duration, ease: "power1.inOut", onUpdate: draw });
}
