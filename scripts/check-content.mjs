// Strict content check: every display string in src/data/content.json must appear in the
// built site (dist/) exactly as written, as real visible text, in the static HTML.
// Usage: npm run build && node scripts/check-content.mjs [content.json] [dist]
// Exit code 1 on any failure.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const CONTENT = process.argv[2] || "src/data/content.json";
const DIST = process.argv[3] || "dist";

// ---------------------------------------------------------------------------
// 1. What counts as content
// ---------------------------------------------------------------------------
// Keys that are instructions/metadata, not content to display (plus any key starting with "_").
const SKIP_KEYS = [
  "image_prompt", "image_prompts", "avatar_prompt", "icon_hint", "href",
  "brand_suggestions", "start", "end", "timezone",
];
const SKIP = new Set(SKIP_KEYS);

// Long strings must appear exactly once. Legitimate repeats are listed here with a reason.
const ONCE_MIN_LENGTH = 30;
const ALLOWED_REPEATS = new Map([
  ["flagship_event.venue", "festival header details and the map caption"],
]);

const strings = [];
function walk(node, path) {
  if (node === null || node === undefined) return;
  if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${path}[${i}]`));
  if (typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith("_") || SKIP.has(k)) continue;
      walk(v, path ? `${path}.${k}` : k);
    }
    return;
  }
  strings.push({ path, text: String(node), section: path.split(/[.[]/)[0] });
}
const content = JSON.parse(readFileSync(CONTENT, "utf8"));
walk(content, "");

// ---------------------------------------------------------------------------
// 2. Normalising: entities, curly vs straight quotes, whitespace, case. Nothing else.
// ---------------------------------------------------------------------------
const NAMED = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", mdash: "—", ndash: "–", copy: "©", pound: "£", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", rarr: "→", times: "×" };
const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
const normalise = (s) =>
  decode(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();

// ---------------------------------------------------------------------------
// 3. Parse the HTML into text buckets by visibility
// ---------------------------------------------------------------------------
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const RAW_SKIP = new Set(["script", "style"]);
const ATTRS = ["aria-label", "alt", "title", "placeholder", "content", "value"];

function reasonFor(tag, attrs, parentTag) {
  if (tag === "head") return "in <head>";
  if (tag === "template") return "in <template>";
  if (tag === "noscript") return "in <noscript>";
  if (attrs["aria-hidden"] === "true") return 'aria-hidden="true"';
  const style = (attrs.style || "").replace(/\s+/g, "").toLowerCase();
  if (/display:none/.test(style)) return "inline display:none";
  if (/visibility:hidden/.test(style)) return "inline visibility:hidden";
  if ((tag === "title" || tag === "desc") && parentTag !== "head") return `SVG <${tag}>`;
  if (/(^|\s)sr-only(\s|$)/.test(attrs.class || "")) return "visually hidden (.sr-only)";
  if ("hidden" in attrs) {
    const isPanel = "data-panel" in attrs || attrs.role === "tabpanel";
    return isPanel ? "INACTIVE_TAB" : "hidden attribute";
  }
  return null;
}

function parseAttrs(src) {
  const attrs = {};
  const re = /([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(src))) attrs[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? "");
  return attrs;
}

function parse(html) {
  const buckets = new Map([["visible", []]]); // reason -> array of text pieces
  const attrTexts = []; // { name, value }
  const stack = []; // { tag, reason }
  const push = (reason, text) => {
    if (!buckets.has(reason)) buckets.set(reason, []);
    buckets.get(reason).push(text);
  };
  const boundary = () => buckets.forEach((arr) => arr.push("\n"));
  const currentReason = () => {
    let tab = null;
    for (const el of stack) {
      if (el.reason === "INACTIVE_TAB") tab = el.reason;
      else if (el.reason) return el.reason;
    }
    return tab ?? "visible";
  };

  let i = 0;
  while (i < html.length) {
    if (html.startsWith("<!--", i)) {
      const end = html.indexOf("-->", i + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    if (html[i] === "<" && /[a-zA-Z/!]/.test(html[i + 1] || "")) {
      const end = html.indexOf(">", i);
      const tagSrc = html.slice(i + 1, end);
      i = end + 1;
      if (tagSrc.startsWith("!")) continue; // doctype
      boundary();
      if (tagSrc.startsWith("/")) {
        const name = tagSrc.slice(1).trim().toLowerCase();
        const idx = stack.map((s) => s.tag).lastIndexOf(name);
        if (idx !== -1) stack.length = idx;
        continue;
      }
      const name = tagSrc.match(/^[^\s/>]+/)[0].toLowerCase();
      const attrs = parseAttrs(tagSrc.slice(name.length));
      for (const a of ATTRS) if (attrs[a]) attrTexts.push({ name: a, value: attrs[a] });
      if (RAW_SKIP.has(name)) {
        const close = html.toLowerCase().indexOf(`</${name}`, i);
        i = close === -1 ? html.length : close;
        continue;
      }
      const selfClosing = tagSrc.trimEnd().endsWith("/") || VOID.has(name);
      if (!selfClosing) stack.push({ tag: name, reason: reasonFor(name, attrs, stack.at(-1)?.tag) });
      continue;
    }
    const next = html.indexOf("<", i + 1);
    const text = html.slice(i, next === -1 ? html.length : next);
    i = next === -1 ? html.length : next;
    if (text.trim()) push(currentReason(), text);
  }

  const joined = new Map();
  buckets.forEach((arr, reason) => joined.set(reason, normalise(arr.join(""))));
  return { buckets: joined, attrs: attrTexts.map((a) => ({ ...a, value: normalise(a.value) })) };
}

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith(".html") ? [p] : [];
  });
}

const pages = htmlFiles(DIST).map((f) => parse(readFileSync(f, "utf8")));
const bucket = (reason) => pages.map((p) => p.buckets.get(reason) ?? "").join(" \n ");
const visible = bucket("visible");
const reasons = [...new Set(pages.flatMap((p) => [...p.buckets.keys()]))].filter((r) => r !== "visible");
const attrs = pages.flatMap((p) => p.attrs);

// ---------------------------------------------------------------------------
// 4. Matching: whole string, bounded (no match in the middle of a word)
// ---------------------------------------------------------------------------
const isWord = (c) => !!c && /[\p{L}\p{N}]/u.test(c);
function count(hay, needle) {
  let n = 0;
  let from = 0;
  const startWord = isWord(needle[0]);
  const endWord = isWord(needle.at(-1));
  for (;;) {
    const at = hay.indexOf(needle, from);
    if (at === -1) return n;
    const before = hay[at - 1];
    const after = hay[at + needle.length];
    if (!(startWord && isWord(before)) && !(endWord && isWord(after))) n++;
    from = at + 1;
  }
}
/** Longest prefix or suffix (in characters, cut at word ends) found in the visible text. */
function partial(t) {
  const words = t.split(" ");
  let best = 0;
  for (let k = words.length - 1; k >= 2; k--) {
    const pre = words.slice(0, k).join(" ");
    const suf = words.slice(words.length - k).join(" ");
    const hit = Math.max(count(visible, pre) ? pre.length : 0, count(visible, suf) ? suf.length : 0);
    if (hit) { best = hit; break; }
  }
  return best / t.length;
}

// ---------------------------------------------------------------------------
// 5. Run
// ---------------------------------------------------------------------------
const results = strings.map((s) => {
  const t = normalise(s.text);
  const n = count(visible, t);
  if (n > 0) return { ...s, status: "found", n };
  const hiddenIn = reasons.filter((r) => count(bucket(r), t) > 0);
  if (hiddenIn.length === 1 && hiddenIn[0] === "INACTIVE_TAB") return { ...s, status: "tab", n: 0 };
  const inAttr = [...new Set(attrs.filter((a) => count(a.value, t) > 0).map((a) => a.name))];
  if (hiddenIn.length || inAttr.length) {
    const where = [...hiddenIn.filter((r) => r !== "INACTIVE_TAB"), ...inAttr.map((a) => `${a} attribute`)];
    return { ...s, status: "notvisible", where };
  }
  const p = t.split(" ").length > 2 ? partial(t) : 0;
  if (p >= 0.3) return { ...s, status: "partial", pct: Math.round(p * 100) };
  return { ...s, status: "missing" };
});

// repeats
const repeats = results.filter((r) => r.status === "found" && r.n > 1);
const dupFails = repeats.filter((r) => r.text.length >= ONCE_MIN_LENGTH && !ALLOWED_REPEATS.has(r.path));

// count-up numbers must be final values in the static HTML (no JS ran here)
const countUps = [
  ...(content.about?.key_facts ?? []).map((f, i) => ({ path: `about.key_facts[${i}].value`, text: f.value })),
  ...(content.flagship_event?.last_year ?? []).map((f, i) => ({ path: `flagship_event.last_year[${i}].value`, text: f.value })),
].map((c) => ({ ...c, ok: count(visible, normalise(c.text)) > 0 }));

// required demo label (from the brief, not content.json): header + footer
const DEMO = "Demo content — fictional organisation";
const demoCount = count(visible, normalise(DEMO));

// ---------------------------------------------------------------------------
// 6. Report
// ---------------------------------------------------------------------------
const trunc = (s, n = 70) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
console.log(`Strict content check: ${strings.length} strings from ${CONTENT} against ${DIST}/ (${pages.length} page)`);
console.log(`Skipped keys: any key starting with "_", ${SKIP_KEYS.join(", ")}`);
console.log(`Not counted as visible: <head>, <template>, <noscript>, aria-hidden="true", hidden attribute, inline display:none / visibility:hidden, SVG <title>/<desc>, .sr-only, attributes (${ATTRS.join(", ")})`);
console.log(`Matching: whole string after normalising entities, quotes, whitespace and case only.\n`);

const fails = results.filter((r) => ["missing", "partial", "notvisible"].includes(r.status));
const print = (label, list, fmt) => {
  if (!list.length) return;
  console.log(`${label} (${list.length}):`);
  list.forEach((r) => console.log("  " + fmt(r)));
  console.log("");
};
print("✗ MISSING", results.filter((r) => r.status === "missing"), (r) => `${r.path}: "${trunc(r.text)}"`);
print("✗ PARTIAL", results.filter((r) => r.status === "partial"), (r) => `${r.path}: only ${r.pct}% found: "${trunc(r.text)}"`);
print("✗ PRESENT BUT NOT PROPERLY VISIBLE", results.filter((r) => r.status === "notvisible"), (r) => `${r.path} [${r.where.join("; ")}]: "${trunc(r.text)}"`);
print("✗ DUPLICATED (long strings must appear once)", dupFails, (r) => `${r.path} ×${r.n}: "${trunc(r.text)}"`);
print("• In inactive tab (allowed)", results.filter((r) => r.status === "tab"), (r) => `${r.path}: "${trunc(r.text)}"`);
print("• Repeats (shown for review)", repeats, (r) => `×${r.n}  ${r.path}: "${trunc(r.text, 50)}"${ALLOWED_REPEATS.has(r.path) ? `  (allowed: ${ALLOWED_REPEATS.get(r.path)})` : ""}`);

const cuFails = countUps.filter((c) => !c.ok);
console.log(`Count-up numbers as final values in static HTML: ${countUps.map((c) => `${c.text} ${c.ok ? "✓" : "✗"}`).join(", ")}`);
console.log(`Demo label "${DEMO}" visible: ×${demoCount} ${demoCount >= 2 ? "✓ (header + footer)" : "✗"}\n`);

// summary table by section
const sections = [...new Set(strings.map((s) => s.section))];
const row = (cells) => cells.map((c, i) => (i === 0 ? String(c).padEnd(18) : String(c).padStart(9))).join("");
console.log(row(["section", "total", "found", "missing", "partial", "not-vis", "in-tab"]));
console.log("-".repeat(18 + 9 * 6));
const tally = (list) => [
  list.length,
  list.filter((r) => r.status === "found").length,
  list.filter((r) => r.status === "missing").length,
  list.filter((r) => r.status === "partial").length,
  list.filter((r) => r.status === "notvisible").length,
  list.filter((r) => r.status === "tab").length,
];
sections.forEach((sec) => console.log(row([sec, ...tally(results.filter((r) => r.section === sec))])));
console.log("-".repeat(18 + 9 * 6));
console.log(row(["TOTAL", ...tally(results)]));

const failed = fails.length + dupFails.length + cuFails.length + (demoCount >= 2 ? 0 : 1);
if (failed) {
  console.log(`\n✗ FAIL: ${failed} problem(s).`);
  process.exit(1);
}
console.log("\n✓ PASS: all content present as visible text.");
