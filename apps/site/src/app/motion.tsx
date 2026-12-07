"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { closing } from "../motion/closing";
import { hero } from "../motion/hero";
import { logos } from "../motion/logos";
import { sections } from "../motion/sections";
import { integrations, wheel } from "../motion/wheel";

export function Motion({ root }: { root: HTMLElement | null }) {
  useEffect(() => {
    if (!root) return;
    // Real time, not frame count: the hero has to stay in step with the Rive globe.
    gsap.ticker.lagSmoothing(0);
    const stops = [
      hero(root),
      wheel(root),
      closing(root),
      sections(root),
      logos(root),
      integrations(root),
    ];
    return () => stops.forEach((stop) => stop());
  }, [root]);
  return null;
}
