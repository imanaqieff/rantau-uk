// Render scripts/og/og-image.svg to public/og-image.png (1200x630) with the locally installed Chrome.
// Fonts are the same self-hosted woff2 files the site uses, embedded as data URIs for the render only.
// Usage: node scripts/og/render.mjs [path-to-chrome]
import { readFileSync, writeFileSync, mkdtempSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const chrome = process.argv[2] || process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const font = (p) => readFileSync(resolve("node_modules/@fontsource", p)).toString("base64");
const face = (family, file, weight) =>
  `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${font(file)}) format("woff2")}`;

const svg = readFileSync("scripts/og/og-image.svg", "utf8");
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${face("Young Serif", "young-serif/files/young-serif-latin-400-normal.woff2", 400)}
${face("Libre Franklin", "libre-franklin/files/libre-franklin-latin-600-normal.woff2", 600)}
html,body{margin:0;width:1200px;height:630px;overflow:hidden}svg{display:block}
</style></head><body>${svg}</body></html>`;

const dir = mkdtempSync(join(tmpdir(), "og-"));
const page = join(dir, "og.html");
writeFileSync(page, html);
const out = resolve("public/og-image.png");
execFileSync(chrome, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
  `--user-data-dir=${join(dir, "profile")}`, "--window-size=1200,630", "--virtual-time-budget=2000",
  `--screenshot=${out}`, pathToFileURL(page).href,
], { stdio: "ignore" });
console.log(`wrote ${out} (${Math.round(statSync(out).size / 1024)} KB)`);
