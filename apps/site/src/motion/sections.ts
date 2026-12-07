import { panels } from "./panels";

export function sections(root: HTMLElement) {
  const canvases = [...root.querySelectorAll<HTMLCanvasElement>("section canvas")].filter(
    (c) => !c.matches("[data-reveal-canvas], [data-masthead] canvas, .hidden"),
  );
  return panels(canvases);
}
