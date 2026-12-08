// Ports the saved page in the repo root into this Next.js app unchanged:
// copies its asset folder to public/saved/ and writes its styles + body markup to public/ported.html.
// Scripts are dropped (they belong to the original site's runtime); motion is redone with GSAP.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { callers, hero, mark, pageOf, pages, reveal, stack, text } from "./copy.mjs";

const root = new URL("../../../", import.meta.url).pathname;
const page = readdirSync(root).find((f) => f.endsWith(".html"));
if (!page) throw new Error("No saved .html page in the repo root");
const assets = page.replace(/\.html$/, "_files");
if (!existsSync(root + assets)) throw new Error(`Missing asset folder: ${assets}`);
const saved = new URL("../public/saved/", import.meta.url).pathname;
rmSync(saved, { recursive: true, force: true });
cpSync(root + assets, saved, { recursive: true });

let html = readFileSync(root + page, "utf8");
for (const prefix of [
  `./${assets}/`,
  `./${assets.replaceAll("&", "&amp;")}/`,
  `./${encodeURI(assets)}/`,
  `./${encodeURIComponent(assets)}/`,
])
  html = html.split(prefix).join("/saved/");

const head = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html;
const keep = (s) =>
  (
    s.match(
      /<style[\s\S]*?<\/style>|<link[^>]+rel=["']?stylesheet[^>]*>|<link[^>]+rel=["']?preload[^>]*as=["']?font[^>]*>/gi,
    ) ?? []
  ).join("\n");
const noScripts = (s) =>
  s.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<noscript[\s\S]*?<\/noscript>/gi, "");

// React 19 adopts stylesheets tagged by the original Next.js build; strip the tags so it leaves them alone.
const untag = (s) => s.replace(/\sdata-(precedence|href)=("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
// The save caught the hero after its intro; start it in the light state the intro plays from.
const lightHero = (s) => s.replace(/(<div data-masthead=""[^>]*?) dark" data-dark="">/, '$1">');

const swap = (s, pairs) =>
  pairs.reduce((s, [from, to]) => {
    const node = new RegExp(`>(\\s*)${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s*)<`, "g");
    if (!node.test(s)) throw new Error(`Copy not found: ${from}`);
    return s.replace(node, (_, a, b) => `>${a}${to}${b}<`).replaceAll(`="${from}"`, `="${to}"`);
  }, s);
const letters = (t, cls) =>
  [...t].map((c) => `<span data-reveal-char="true" class="${cls}">${c}</span>`).join("");
const relabel = (s, pairs) =>
  s.replace(
    /(<span data-reveal-text="true"[^>]*>)([\s\S]*?)(<\/span><span aria-hidden)/g,
    (all, open, inner, close) => {
      const to = pairs.find(([from]) => inner.replace(/<[^>]+>/g, "") === from)?.[1];
      if (!to) return all;
      const cls = inner.match(/data-reveal-char="true" class="([^"]*)"/)?.[1];
      return open + (cls ? letters(to, cls) : to) + close;
    },
  );
// Text chips drawn as SVG files so the logo motion keeps working on plain <img> swaps.
const chipDir = new URL("../public/chips/", import.meta.url).pathname;
rmSync(chipDir, { recursive: true, force: true });
mkdirSync(chipDir, { recursive: true });
const chip = (name, size, fill, w, h) => {
  const file = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".svg";
  writeFileSync(
    chipDir + file,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><text x="${w / 2}" y="${h / 2}" dy="0.35em" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="${size}" font-weight="500" letter-spacing="-0.02em" fill="${fill}">${name}</text></svg>`,
  );
  return `/chips/${file}`;
};
// Integration tile: a hairline icon on a 24 grid, scaled up, with its label underneath.
const tile = (name, icon) => {
  const file = "tile-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".svg";
  writeFileSync(
    chipDir + file,
    `<svg xmlns="http://www.w3.org/2000/svg" width="201" height="201" viewBox="0 0 201 201"><g transform="translate(70.5 50) scale(2.5)" fill="none" stroke="#ffffff" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round">${icon}</g><text x="100.5" y="152" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="16" font-weight="500" letter-spacing="-0.01em" fill="#ffffff" fill-opacity="0.75">${name}</text></svg>`,
  );
  return `/chips/${file}`;
};
const hashOf = (src) => src.match(/[0-9a-f]{40}/)?.[0];
const relogo = (s) => {
  const row = [...s.matchAll(/<img[^>]*src="([^"]*-(?!24x)\d+x2[47](?:\(1\))?\.svg[^"]*)"/g)].map(
    (m) => hashOf(m[1]),
  );
  const tiles = [
    ...s.matchAll(/<img[^>]*(?:201|147)"[^>]*src="([^"]*-(?:201x201|147x147)\.svg)"/g),
  ].map((m) => hashOf(m[1]));
  const map = new Map();
  [...new Set(row)].forEach((h, i) => {
    const name = stack[i % stack.length];
    const w =
      Math.ceil(
        [...name].reduce(
          (n, c) =>
            n + (/[MWmw]/.test(c) ? 15 : /[A-Z]/.test(c) ? 12 : /[ .ijlt]/.test(c) ? 5.5 : 9.6),
          0,
        ),
      ) + 4;
    map.set(h, { name, w, h: 24, src: chip(name, 17, "#5E625E", w, 24) });
  });
  [...new Set(tiles)].forEach((h, i) => {
    const [name, icon] = callers[i % callers.length];
    map.set(h, { name, w: 201, h: 201, src: tile(name, icon) });
  });
  if (map.size < 30) throw new Error(`Expected 34 logos, found ${map.size}`);
  s = s.replace(/<img[^>]*>/g, (img) => {
    const c = map.get(hashOf(img.match(/src="([^"]*)"/)?.[1] ?? ""));
    if (!c) return img;
    return img
      .replace(/alt="[^"]*"/, `alt="${c.name}"`)
      .replace(/src="[^"]*"/, `src="${c.src}"`)
      .replace(/\ssrcset="[^"]*"/, "")
      .replace(/width="\d+"/, `width="${c.w}"`)
      .replace(/height="\d+"/, `height="${c.h}"`);
  });
  return s.replace(
    /(<button type="button" aria-label=")[^"]*("[^>]*>(?:(?!<\/button>)[\s\S])*?integration-slide(?:(?!<\/button>)[\s\S])*?<img alt=")([^"]*)"/g,
    (_, a, b, alt) => `${a}${alt}${b}${alt}"`,
  );
};

// Drops a whole section (and the padded wrapper section it sits alone in) by matching tags.
const dropSection = (s, marker, tag = "section") => {
  const inner = s.indexOf(marker);
  if (inner < 0) throw new Error(`Section not found: ${marker}`);
  const start = s.lastIndexOf(`<${tag}`, inner);
  const tags = new RegExp(`<(/?)${tag}\\b`, "g");
  tags.lastIndex = start;
  for (let depth = 0, m; (m = tags.exec(s));) {
    depth += m[1] ? -1 : 1;
    if (!depth) return s.slice(0, start) + s.slice(m.index + `</${tag}>`.length);
  }
  throw new Error(`Unclosed ${tag}: ${marker}`);
};

const rebrand = (s) => {
  s = dropSection(s, '<section aria-roledescription="carousel"');
  s = dropSection(s, ">Fyxer scales globally without letting tax compliance slow them down</h3>");
  // The original site's cookie banner (CookieYes) has no script behind it here.
  while (s.includes('<div class="cky-')) s = dropSection(s, '<div class="cky-', "div");
  // The city photos around "Protect users" are Sphere's own.
  for (const a of ["130/140", "294/318", "221/241", "176/192"])
    s = dropSection(s, `aspect-${a} bg-stone-20`, "div");
  s = relogo(s);
  const [start, end] = [s.indexOf("<h1"), s.indexOf("</h1>")];
  s = s.slice(0, start) + swap(relabel(s.slice(start, end), hero), hero) + s.slice(end);
  s = s.replace(
    /(aria-label=")Sphere(" href="[^"]*">)<span class="size-8">[\s\S]*?<\/svg><\/span><svg[\s\S]*?<\/svg><\/a>/g,
    `$1Krisis$2${mark}</a>`,
  );
  s = s.replace(/<link rel="preload" href="https:\/\/www\.getsphere\.com[^>]*>/g, "");
  s = s.replaceAll(/href="https:\/\/www\.getsphere\.com[^"]*"/g, 'href="#"');
  return link(swap(relabel(s, reveal), text));
};

// Points the header, buttons and footer at the app's own pages.
const link = (s) => {
  const nav = pages
    .map(
      ([href, label]) =>
        `<li><a class="cursor-pointer transition-opacity duration-300 opacity-100" href="${href}">${label}</a></li>`,
    )
    .join("");
  s = s.replace(/(<nav class="header-nav[^>]*><ul[^>]*>)[\s\S]*?(<\/ul><\/nav>)/, `$1${nav}$2`);
  s = s.replace(
    /href="https:\/\/auth\.getsphere\.com[^"]*" target="_blank" rel="noopener noreferrer"/,
    'href="#"',
  );
  s = s.replace(/aria-label="Krisis" href="#"/g, 'aria-label="Krisis" href="/"');
  for (const [label, href] of Object.entries(pageOf))
    s = s.replace(
      new RegExp(`href="#"([^>]*>(?:<(?!/a>)[^>]*>)*)${label}<`, "g"),
      `href="${href}"$1${label}<`,
    );
  return s;
};

// The blog carousel has no real posts behind it.
const dropBlog = (s) =>
  s.replace(
    /<section(?:(?!<section)[\s\S])*?Everything we learned building[\s\S]*?<\/section>/,
    "",
  );

const REPO = "https://github.com/victorjayeoba/krisis";
const FOOTER_COLUMNS = [
  [
    "Product",
    [
      ["Token Checker", "/check"],
      ["Verdict Feed", "/feed"],
      ["Scam Alerts", "/alerts"],
      ["Model Market", "/market"],
    ],
  ],
  [
    "Under the hood",
    [
      ["X Layer Backtest", `${REPO}/blob/main/docs/BACKTEST.md`],
      ["The Circuits", `${REPO}#how-it-works`],
      ["bnn2tape", `${REPO}/tree/main/packages/bnn2tape`],
    ],
  ],
  [
    "Project",
    [
      ["Source on GitHub", REPO],
      ["Business", `${REPO}#business`],
      ["TapeOut Accelerate", "https://web3.okx.com/xlayer/build-x-series"],
    ],
  ],
];
const GITHUB_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

// The template's footer links to its own pages and social accounts; ours link to Krisis.
const ownFooter = (s) => {
  const ext = (href) =>
    href.startsWith("http") ? ' target="_blank" rel="noopener noreferrer"' : "";
  const item = ([label, href]) =>
    `<li class="relative group overflow-visible"><a href="${href}"${ext(href)}><span class="transition-[translate] inline-block translate-x-0 md:group-hover:translate-x-5 duration-1000 ease-spring-smooth">${label}</span></a></li>`;
  const cols = FOOTER_COLUMNS.map(
    ([title, links]) =>
      `<div class="flex-auto"><p class="mb-4 md:mb-6 text-btn-16 text-[#8A8F8A]">${title}</p><ul class="space-y-3 text-btn-16">${links.map(item).join("")}</ul></div>`,
  ).join("");
  s = s.replace(
    /(<div class="grid gap-8 grid-cols-2 sm:grid-cols-3 lg:flex  lg:gap-12">)[\s\S]*?(<\/div><\/div><div class="md:flex-none">)/,
    `$1${cols}$2`,
  );
  s = s.replace(
    /(<p class="mb-4 md:mb-6 text-btn-16 text-\[#8A8F8A\]">)Follow us on(<\/p><ul class="flex flex-wrap gap-3">)[\s\S]*?(<\/ul>)/,
    `$1Source$2<li><a href="${REPO}" target="_blank" rel="noopener noreferrer" aria-label="GitHub" class="flex size-8 items-center justify-center bg-white/4 hover:bg-white/10 rounded-md text-white">${GITHUB_ICON}</a></li>$3`,
  );
  return s.replace(
    /©\s*(?:<!-- -->)?2026(?:<!-- -->)?\s*(?:<!-- -->)?\s*(?:<!-- -->)?Krisis(?:<!-- -->)? All rights reserved\./,
    "Every verdict judged by 1,609 NAND gates and one latch, on X Layer.",
  );
};

const out = ownFooter(dropBlog(rebrand(lightHero(untag(keep(head) + "\n" + noScripts(body))))));
writeFileSync(new URL("../public/ported.html", import.meta.url), out);
// The new app pages reuse the real header, footer and styles around their own content.
writeFileSync(
  new URL("../public/shell.json", import.meta.url),
  JSON.stringify({
    styles: untag(keep(head)),
    header: out.match(/<header[\s\S]*?<\/header>/)[0],
    footer: out.match(/<footer[\s\S]*?<\/footer>/)[0],
    sprite: out.match(/<svg style="display:none"[\s\S]*?<\/svg>/)?.[0] ?? "",
  }),
);
// Keep only assets the ported markup or its stylesheets point at. The rest (the original site's
// scripts, trackers and unused media) never ships.
const css = readdirSync(saved).filter((f) => f.endsWith(".css"));
const used = out + css.map((f) => readFileSync(saved + f, "utf8")).join("");
for (const f of readdirSync(saved)) if (!used.includes(f)) rmSync(saved + f, { recursive: true });
console.log(`ported: ${(body.length / 1024).toFixed(0)} KB body, assets in public/saved/`);
