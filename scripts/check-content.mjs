// Checks that every display string in src/data/content.json appears in the built site (dist/).
// Usage: npm run build && node scripts/check-content.mjs
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const CONTENT = process.argv[2] || "src/data/content.json";
const DIST = process.argv[3] || "dist";

// Keys that are instructions/metadata, not content to display.
const SKIP_KEYS = new Set([
  "image_prompt", "image_prompts", "avatar_prompt", "icon_hint", "href",
  "brand_suggestions", "start", "end", "timezone",
]);

const strings = [];
function walk(node, path) {
  if (node === null || node === undefined) return;
  if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${path}[${i}]`));
  if (typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith("_") || SKIP_KEYS.has(k)) continue;
      walk(v, path ? `${path}.${k}` : k);
    }
    return;
  }
  strings.push({ path, text: String(node) });
}
walk(JSON.parse(readFileSync(CONTENT, "utf8")), "");

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith(".html") ? [p] : [];
  });
}

const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&copy;/g, "©")
    .replace(/&pound;/g, "£").replace(/&hellip;/g, "…");

const normalise = (s) =>
  decode(s)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const raw = htmlFiles(DIST).map((f) => readFileSync(f, "utf8")).join(" ");
const visible = normalise(
  raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
);
// Text inside attributes (aria-label, alt, title) also counts, as a fallback.
const everything = normalise(raw.replace(/<[^>]+>/g, (t) => " " + t + " "));

const missing = [];
const attrOnly = [];
for (const { path, text } of strings) {
  const t = normalise(text);
  if (!t) continue;
  if (visible.includes(t)) continue;
  if (everything.includes(t)) attrOnly.push({ path, text });
  else missing.push({ path, text });
}

console.log(`Checked ${strings.length} content strings against ${DIST}/`);
if (attrOnly.length) {
  console.log(`\n⚠ ${attrOnly.length} found only inside HTML attributes (not visible text):`);
  attrOnly.forEach((m) => console.log(`  - ${m.path}: "${m.text}"`));
}
if (missing.length) {
  console.log(`\n✗ ${missing.length} MISSING:`);
  missing.forEach((m) => console.log(`  - ${m.path}: "${m.text}"`));
  process.exit(1);
}
console.log("\n✓ All content present.");
