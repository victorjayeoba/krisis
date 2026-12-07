import gsap from "gsap";

type Slide = (el: HTMLElement, d: number, vertical: boolean) => void;

// Piecewise-linear lookup over values measured on the live wheels at 0, 1, 2, ... steps out.
const lerp = (table: number[], d: number) => {
  const i = Math.min(Math.floor(d), table.length - 2);
  return table[i] + (table[i + 1] - table[i]) * (d - i);
};

// Centres slide `s` of a list in its box and styles every slide by its distance `d` from it.
function track(list: HTMLElement, slide: Slide, query: string) {
  const items = [...list.children] as HTMLElement[];
  items.forEach((b) => (b.style.transform = ""));
  return (s: number) => {
    const vertical = window.matchMedia(query).matches;
    const box = list.parentElement!;
    const pitch = vertical
      ? items[1].offsetTop - items[0].offsetTop
      : items[1].offsetLeft - items[0].offsetLeft;
    const r0 = items[0].getBoundingClientRect();
    const rl = list.getBoundingClientRect();
    const first = vertical ? r0.top - rl.top : r0.left - rl.left;
    const size = vertical
      ? box.clientHeight - items[0].offsetHeight
      : box.clientWidth - items[0].offsetWidth;
    const offset = size / 2 - first - s * pitch;
    list.style.transform = vertical
      ? `translate3d(0, ${offset}px, 0)`
      : `translate3d(${offset}px, 0, 0)`;
    items.forEach((el, k) => slide(el, k - s, vertical));
  };
}

// An auto-advancing looped wheel over three copies of the same slides (Embla-style).
function spin(list: HTMLElement, renders: ((s: number) => void)[], every: number) {
  const items = [...list.children] as HTMLElement[];
  const loop = items.length / 3;
  const state = { s: loop };
  const render = () => renders.forEach((r) => r(state.s));

  const go = (to: number) =>
    gsap.to(state, {
      s: to,
      duration: 0.8,
      ease: "power3.inOut",
      onUpdate: render,
      onComplete: () => {
        state.s = loop + ((((state.s - loop) % loop) + loop) % loop);
        render();
      },
    });

  const auto = gsap
    .timeline({ repeat: -1, paused: true })
    .to({}, { duration: every })
    .call(() => void go(Math.round(state.s) + 1));
  const seen = new IntersectionObserver(([e]) => (e.isIntersecting ? auto.play() : auto.pause()), {
    threshold: 0.2,
  });
  seen.observe(list.parentElement!);

  const click = (e: Event) => {
    const k = items.indexOf((e.target as Element).closest("button") as HTMLElement);
    if (k < 0) return;
    go(k);
    auto.restart();
  };
  list.addEventListener("click", click);
  window.addEventListener("resize", render);
  render();

  return () => {
    auto.kill();
    seen.disconnect();
    list.removeEventListener("click", click);
    window.removeEventListener("resize", render);
  };
}

const COUNTRY_PULL = [0, 5.55, 22.2, 47.17, 74.92];

// "Built for everyone who crosses borders": the centred country is sharp, the ones around it
// shrink, blur and fade.
export function wheel(root: HTMLElement) {
  const list = root.querySelector<HTMLElement>(
    'button[aria-label="Go to Argentina"]',
  )?.parentElement;
  if (!list) return () => {};
  const render = track(
    list,
    (button, d, vertical) => {
      const el = button.firstElementChild as HTMLElement;
      const a = Math.abs(d);
      const scale = Math.max(0.75, 1 - 0.1 * a);
      const shift = -Math.sign(d) * lerp(COUNTRY_PULL, a);
      el.style.transform = vertical
        ? `translate3d(0, ${shift}px, 0) scale(${scale})`
        : `scale(${scale})`;
      el.style.opacity = String(a <= 2 ? 1 - 0.2 * a : Math.max(0, 0.6 * (3 - a)));
      el.style.filter = a < 0.01 ? "none" : `blur(${Math.min(a, 2) * 1.5}px)`;
      el.style.visibility = a >= 3 ? "hidden" : "visible";
    },
    "(min-width: 768px)",
  );
  return spin(list, [render], 2.2);
}

const TILE_PULL = [0, 22.73, 75.38, 143.57, 230];
const TILE_SCALE = [1, 0.7738, 0.7024, 0.619, 0.55];

// "Keep your stack" integrations: app tiles on a wheel, with a reversed tick ruler beside it
// whose centre tick turns green.
export function integrations(root: HTMLElement) {
  const list = root
    .querySelector<HTMLElement>(".integration-slide")
    ?.closest("button")?.parentElement;
  const ruler = root.querySelector<HTMLElement>(".nav-tick")?.closest("button")?.parentElement;
  if (!list) return () => {};
  const tiles = track(
    list,
    (button, d, vertical) => {
      const el = button.querySelector<HTMLElement>(".integration-slide")!;
      const a = Math.abs(d);
      const shift = -Math.sign(d) * lerp(TILE_PULL, a);
      const scale = lerp(TILE_SCALE, a);
      el.style.transform = vertical
        ? `translateY(${shift}px) scale(${scale})`
        : `translateX(${shift}px) scale(${scale})`;
      el.style.opacity = String(Math.max(0, 1 - 0.256 * a));
      el.style.visibility = a >= 4 ? "hidden" : "visible";
      button.querySelector<HTMLElement>("[data-logo]")!.style.opacity = String(
        1 - 0.45 * Math.min(a, 1),
      );
      button.classList.toggle("z-10", a < 0.5);
    },
    "(min-width: 640px)",
  );
  const renders = [tiles];

  if (ruler) {
    const loop = ruler.children.length / 3;
    const ticks = track(
      ruler,
      (button, d) => {
        const a = Math.abs(d);
        const on = a < 0.5;
        const [bar, fill] = button.querySelectorAll<HTMLElement>(".nav-tick > div");
        button.querySelector<HTMLElement>(".nav-tick")!.style.opacity = String(
          Math.max(0.25, 1 - 0.135 * a),
        );
        button.setAttribute("aria-current", String(on));
        bar.style.background = on ? "#99FF4B" : "";
        bar.style.translate = on ? "-20px -50%" : "";
        bar.style.scale = on ? "1.3 1" : "";
        fill.style.scale = on ? "1 1" : "";
      },
      "(min-width: 640px)",
    );
    // The ruler counts down while the tiles count up.
    renders.push((s) => ticks(3 * loop - 1 - s));
  }
  return spin(list, renders, 2.6);
}
