"use client";

import { useEffect, useRef, useState } from "react";
import { Motion } from "./motion";

// The saved markup is injected after load, not hydrated: the browser reshapes some of it while
// parsing, which React hydration can't reconcile.
export default function Page() {
  const ref = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    // A stale second fetch would swap the markup out from under the running animations.
    let live = true;
    fetch("/ported.html")
      .then((r) => r.text())
      .then((html) => {
        if (!live || !ref.current) return;
        ref.current.innerHTML = html;
        document.fonts.ready.then(() => live && setRoot(ref.current));
      });
    return () => {
      live = false;
    };
  }, []);
  return (
    <>
      <div ref={ref} />
      <Motion root={root} />
    </>
  );
}
