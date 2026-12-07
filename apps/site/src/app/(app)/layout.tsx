"use client";

import { useEffect, useState } from "react";

type Shell = { styles: string; header: string; footer: string; sprite: string };

// The app pages sit inside the real ported header and footer, so they share the site's look.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [shell, setShell] = useState<Shell>();
  useEffect(() => {
    fetch("/shell.json")
      .then((r) => r.json())
      .then(setShell);
  }, []);
  return (
    <div className="dark bg-[#0d0e0d] text-white">
      {shell && (
        <div
          className="sticky top-0 z-40 bg-[#0d0e0d]"
          dangerouslySetInnerHTML={{ __html: shell.styles + shell.header }}
        />
      )}
      <main className="min-h-screen pt-16 pb-32 sm:pt-24">
        <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">{children}</div>
      </main>
      {shell && <div dangerouslySetInnerHTML={{ __html: shell.footer + shell.sprite }} />}
    </div>
  );
}
