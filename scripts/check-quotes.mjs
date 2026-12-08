#!/usr/bin/env node
/**
 * check-quotes.mjs — 只读检查已过闸向量的引文是否能从 PDF 文本中核对。
 *
 * 用法:
 *   node scripts/check-quotes.mjs <company> <slug>
 *   node scripts/check-quotes.mjs --gated
 *
 * 输出每条未通过的引文及其缺失片段；数字容差会单独标注。
 */

import fs from "node:fs";
import path from "node:path";
import { checkQuote } from "./lib/quote-check.mjs";

const ROOT = process.cwd();
const gate = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "source-gate.json"), "utf8"));
const args = process.argv.slice(2);
const all = args.includes("--gated");
if (!all && args.length < 2) {
  console.error("Usage: node scripts/check-quotes.mjs <company> <slug> | --gated");
  process.exit(2);
}

const targets = all
  ? Object.entries(gate.products).map(([slug, rec]) => ({ slug, company: rec.company }))
  : [{ company: args[0], slug: args[1] }];

const totals = { checked: 0, exact: 0, fragment: 0, tolerant: 0, fail: 0, exempt: 0 };
let missingText = 0;

for (const { company, slug } of targets) {
  const vectorPath = path.join(ROOT, "data", "vectors", company, `${slug}.vector.json`);
  const textPath = path.join(ROOT, "logs", "pdf-text", company, `${slug}.txt`);
  if (!fs.existsSync(vectorPath)) {
    console.log(`MISSING vector ${company}/${slug}`);
    continue;
  }
  if (!fs.existsSync(textPath)) {
    console.log(`NO-TEXT ${company}/${slug}（先跑 scripts/dump-pdf-text.mjs）`);
    missingText++;
    continue;
  }
  const vector = JSON.parse(fs.readFileSync(vectorPath, "utf8"));
  const pdfText = fs.readFileSync(textPath, "utf8");
  const quotes = [];
  for (const [i, f] of (vector.product_features || []).entries()) {
    if (f.evidence_quote) quotes.push([`product_features[${i}]`, f.evidence_quote, !!(f.evidence_note && f.evidence_note.includes("图像"))]);
  }
  for (const [fieldPath, ev] of Object.entries((vector.source_trace && vector.source_trace.field_evidence) || {})) {
    if (ev && ev.quote) quotes.push([`field_evidence.${fieldPath}`, ev.quote, !!(ev.note && ev.note.includes("图像"))]);
  }
  const failures = [];
  let tolerant = 0;
  for (const [where, quote, exempt] of quotes) {
    const r = checkQuote(quote, pdfText);
    totals.checked++;
    totals[r.level]++;
    if (r.level === "tolerant") tolerant++;
    if (r.level === "fail" && exempt) { totals.fail--; totals.exempt++; }
    if (r.level === "fail" && !exempt) failures.push([where, r.missing]);
  }
  if (failures.length || tolerant) {
    console.log(`${company}/${slug}  quotes=${quotes.length} tolerant=${tolerant} fail=${failures.length}`);
    for (const [where, missing] of failures) {
      console.log(`  x ${where} :: ${missing.join(" | ").slice(0, 200)}`);
    }
  }
}

console.log(
  `\nTOTAL checked=${totals.checked} exact=${totals.exact} fragment=${totals.fragment} tolerant=${totals.tolerant} fail=${totals.fail} exempt=${totals.exempt} no_text=${missingText}`
);
process.exit(totals.fail ? 1 : 0);
