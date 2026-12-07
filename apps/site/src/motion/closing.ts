import gsap from "gsap";
import { reveal } from "./reveal";

// Footer CTA: the heading scans in line by line while the edge ticks step down beside it,
// settling on the last tick as the saved page shows it.
export function closing(root: HTMLElement) {
  const cta = root.querySelector<HTMLElement>(".site-footer-cta");
  const lines = [...(cta?.querySelectorAll<HTMLElement>("h2 [data-reveal-line]") ?? [])];
  if (!cta || !lines.length) return () => {};

  lines.forEach((line) => {
    line.querySelector<HTMLElement>("[data-reveal-overlay]")!.style.display = "";
    line
      .querySelectorAll<HTMLElement>("[data-reveal-char]")
      .forEach((c) => (c.style.opacity = "0"));
  });
  const columns = [...cta.querySelectorAll<HTMLElement>(".w-8\\.25")].map((col) => [
    ...col.querySelectorAll<HTMLElement>("[data-tick]"),
  ]);
  const set = (tick: HTMLElement, on: number, duration = 0.35) => {
    const right = tick.querySelector(".origin-right") !== null;
    gsap.to(tick.querySelector("[data-tick-thick]"), { scaleX: on, duration, ease: "power2.out" });
    gsap.to(tick.querySelector("[data-tick-tail]"), {
      x: on ? 0 : right ? 15 : -15,
      duration,
      ease: "power2.out",
    });
  };
  columns.flat().forEach((t) => set(t, 0, 0));

  let tl: gsap.core.Timeline | undefined;
  const seen = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      tl = gsap.timeline();
      lines.forEach((line, i) => tl!.add(() => void reveal(line, 1.1), i * 0.9));
      const count = columns[0]?.length ?? 0;
      for (let k = 0; k < count; k++) {
        tl.call(() => columns.forEach((col) => set(col[k], 1)), [], 0.1 + k * 0.38);
        if (k < count - 1)
          tl.call(() => columns.forEach((col) => set(col[k], 0)), [], 0.1 + (k + 1) * 0.38 + 0.1);
      }
    },
    { threshold: 0.4 },
  );
  seen.observe(cta);

  return () => {
    seen.disconnect();
    tl?.kill();
  };
}
