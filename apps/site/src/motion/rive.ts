import { Alignment, Fit, Layout, Rive } from "@rive-app/webgl2";
import { panels } from "./panels";

const CDN = "/saved/";

export function playRive(canvas: HTMLCanvasElement, file: string, autoBind: boolean) {
  const rive = new Rive({
    src: `${CDN}${file}.riv`,
    canvas,
    autoplay: true,
    autoBind,
    useOffscreenRenderer: true,
    layout: new Layout({ fit: Fit.Cover, alignment: Alignment.Center }),
    onLoad: () => {
      rive.resizeDrawingSurfaceToCanvas();
      const [machine] = rive.stateMachineNames;
      if (machine) rive.play(machine);
      ((window as unknown as { __rive: Rive[] }).__rive ??= []).push(rive);
    },
  });

  // Only spend GPU time on canvases that are on screen.
  const seen = new IntersectionObserver(([e]) =>
    e.isIntersecting ? rive.startRendering() : rive.stopRendering(),
  );
  seen.observe(canvas);
  const resize = () => rive.resizeDrawingSurfaceToCanvas();
  window.addEventListener("resize", resize);

  return () => {
    seen.disconnect();
    window.removeEventListener("resize", resize);
    rive.cleanup();
  };
}

export function sections(root: HTMLElement) {
  const canvases = [...root.querySelectorAll<HTMLCanvasElement>("section canvas")].filter(
    (c) => !c.matches("[data-reveal-canvas], [data-masthead] canvas, .hidden"),
  );
  return panels(canvases);
}
