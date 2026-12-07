"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { reveal } from "@/motion/reveal";

/** Text that switches on behind the site's green scanline band, like the hero words. */
export function Scan({
  text,
  className = "",
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const call = gsap.delayedCall(delay, () => {
      if (ref.current) reveal(ref.current, 0.5 + text.length * 0.025);
    });
    return () => {
      call.kill();
    };
  }, [text, delay]);
  return (
    <span ref={ref} aria-label={text} className={`relative inline-block ${className}`}>
      <span data-reveal-text aria-hidden className="whitespace-pre-wrap">
        {[...text].map((c, i) => (
          <span key={i} data-reveal-char style={{ opacity: 0 }}>
            {c}
          </span>
        ))}
      </span>
      <span
        data-reveal-overlay
        aria-hidden
        className="pointer-events-none absolute top-0 left-0"
        style={{ bottom: "-8%" }}
      >
        <canvas data-reveal-canvas className="block h-full w-full" />
      </span>
    </span>
  );
}
