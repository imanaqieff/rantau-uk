// Compare src/data/content.json with the original brief file, value by value.
// Usage: node scripts/compare-content.mjs <path-to-original.json> [src/data/content.json]
import { readFileSync } from "node:fs";

const [originalPath, oursPath = "src/data/content.json"] = process.argv.slice(2);
if (!originalPath) {
  console.error("Usage: node scripts/compare-content.mjs <path-to-original.json>");
  process.exit(2);
}
const read = (p) => JSON.parse(readFileSync(p, "utf8").replace(/^﻿/, ""));
const a = read(originalPath);
const b = read(oursPath);

const flat = (node, path = "", out = new Map()) => {
  if (node !== null && typeof node === "object") {
    const entries = Array.isArray(node) ? node.map((v, i) => [`[${i}]`, v]) : Object.entries(node).map(([k, v]) => [path ? `.${k}` : k, v]);
    if (!entries.length) out.set(path, JSON.stringify(node));
    for (const [k, v] of entries) flat(v, path + k, out);
  } else out.set(path, node);
  return out;
};
const fa = flat(a);
const fb = flat(b);
const diffs = [];
for (const [k, v] of fa) {
  if (!fb.has(k)) diffs.push(`missing in ours: ${k} = ${JSON.stringify(v)}`);
  else if (fb.get(k) !== v) diffs.push(`differs: ${k}\n    original: ${JSON.stringify(v)}\n    ours:     ${JSON.stringify(fb.get(k))}`);
}
for (const k of fb.keys()) if (!fa.has(k)) diffs.push(`extra in ours: ${k} = ${JSON.stringify(fb.get(k))}`);

console.log(`Compared ${fa.size} values (original) with ${fb.size} values (ours).`);
if (diffs.length) {
  console.log(`✗ ${diffs.length} difference(s):\n  ` + diffs.join("\n  "));
  process.exit(1);
}
console.log("✓ Identical: every key and value matches.");
