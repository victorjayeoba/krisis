"use client";

import { useEffect, useState } from "react";

const LINKS = [
  ["Check a token", "/check"],
  ["Verdict feed", "/feed"],
  ["Scam alerts", "/alerts"],
  ["Model market", "/market"],
  ["Source on GitHub", "https://github.com/victorjayeoba/krisis"],
];

// The ported header's hamburger lost its script in the port, so this listens for it and opens our own menu.
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest?.(".hamburger-menu")) setOpen((o) => !o);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  useEffect(() => {
    document.querySelectorAll(".hamburger-menu").forEach((b) => {
      b.setAttribute("data-state", open ? "open" : "closed");
      b.setAttribute("aria-expanded", String(open));
    });
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  if (!open) return null;
  return (
    <nav
      aria-label="Menu"
      className="fixed inset-x-0 top-16 bottom-0 z-50 bg-[#0d0e0d] px-6 pt-6 text-white lg:hidden"
    >
      <ul className="grid gap-1">
        {LINKS.map(([label, href]) => (
          <li key={href}>
            <a
              href={href}
              onClick={() => setOpen(false)}
              className="block border-b border-white/10 py-4 font-heading text-[28px] font-light"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
