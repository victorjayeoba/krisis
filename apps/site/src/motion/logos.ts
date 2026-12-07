import gsap from "gsap";

const HEIGHT = 32;

// Desktop logo row under the hero: every 1.2s one slot swaps its logo for the next one from the
// marquee's list, the old one shrinking out as the new one grows in.
export function logos(root: HTMLElement) {
  const slots = [...root.querySelectorAll<HTMLElement>("[data-masthead] ul.max-md\\:hidden > li")];
  const pool = [
    ...root.querySelectorAll<HTMLImageElement>("[data-ticker-track] > ul:first-child img"),
  ];
  if (!slots.length || !pool.length) return () => {};

  // The save caught one slot mid-swap: keep only the logo that was fading in.
  slots.forEach((li) => {
    const spans = li.querySelectorAll("span");
    spans.forEach((sp, i) => i < spans.length - 1 && sp.remove());
    gsap.set(li.querySelector("span"), { opacity: 1, scale: 1 });
  });

  const shown = () => slots.map((li) => li.querySelector("img")?.alt);
  let next = 0;
  let last = -1;

  const swap = () => {
    let k = Math.floor(Math.random() * slots.length);
    if (k === last) k = (k + 1) % slots.length;
    last = k;
    const visible = shown();
    while (visible.includes(pool[next % pool.length].alt)) next++;
    const logo = pool[next++ % pool.length];

    const old = slots[k].querySelector<HTMLElement>("span")!;
    const fresh = old.cloneNode(true) as HTMLElement;
    const img = fresh.querySelector("img")!;
    img.alt = logo.alt;
    img.src = logo.src;
    img.removeAttribute("srcset");
    img.style.height = `${HEIGHT}px`;
    img.style.width = `${(logo.width / logo.height) * HEIGHT}px`;
    slots[k].append(fresh);

    gsap.to(old, {
      opacity: 0,
      scale: 0.72,
      duration: 0.36,
      ease: "power2.in",
      onComplete: () => old.remove(),
    });
    gsap.fromTo(
      fresh,
      { opacity: 0, scale: 0.72 },
      { opacity: 1, scale: 1, duration: 0.36, delay: 0.36, ease: "power2.out" },
    );
  };

  const loop = gsap.timeline({ repeat: -1, delay: 3.4 }).call(swap).to({}, { duration: 1.21 });
  return () => loop.kill();
}
