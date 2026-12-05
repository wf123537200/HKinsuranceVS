#!/usr/bin/env node
/**
 * verify-pdf-sources.mjs — 实测 MANIFEST 里的官网 PDF 链接是否真的能下载
 *
 * 用法: node scripts/verify-pdf-sources.mjs [manifest.csv]
 * 默认: logs/pdf-fetch-2026-12-04/MANIFEST.csv
 *
 * 通过标准: HTTP 200 + application/pdf + %PDF 文件头 + 完整下载 + sha256 与清单一致。
 * 输出: logs/pdf-source-check/results.csv
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";

const manifestPath = process.argv[2] || "logs/pdf-fetch-2026-12-04/MANIFEST.csv";
const outDir = path.join("logs", "pdf-source-check");
fs.mkdirSync(outDir, { recursive: true });

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.replace(/^﻿/, ""), r[i] ?? ""])));
}

const rows = parseCsv(fs.readFileSync(manifestPath, "utf-8")).filter((r) => /^https?:\/\//.test(r.source_url));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const OUT = path.join(outDir, "results.csv");
fs.writeFileSync(OUT, "﻿slug,company,status,content_type,bytes,sha_match,verdict,final_url,error\n");

async function check(row) {
  const rec = { slug: row.slug, company: row.company };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 90000);
    const res = await fetch(row.source_url, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "user-agent": UA, accept: "application/pdf,*/*", referer: new URL(row.source_url).origin + "/" },
    });
    clearTimeout(timer);
    const buf = Buffer.from(await res.arrayBuffer());
    rec.status = res.status;
    rec.type = res.headers.get("content-type") || "";
    rec.bytes = buf.length;
    rec.sha = crypto.createHash("sha256").update(buf).digest("hex");
    rec.sha_match = !row.sha256 || rec.sha === row.sha256;
    rec.final_url = res.url;
    const ok = res.status === 200 && /application\/pdf/i.test(rec.type)
      && buf.subarray(0, 5).toString("latin1").startsWith("%PDF") && rec.bytes > 10000;
    rec.verdict = ok ? (rec.sha_match ? "pass" : "file-diff") : "download-fail";
  } catch (e) {
    rec.verdict = "download-fail";
    rec.error = String(e && e.message ? e.message : e);
  }
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  fs.appendFileSync(OUT, [rec.slug, rec.company, rec.status, rec.type, rec.bytes, rec.sha_match, rec.verdict, rec.final_url, rec.error].map(esc).join(",") + "\n");
  console.log(`${rec.verdict.padEnd(14)} ${rec.company.padEnd(14)} ${rec.slug}`);
}

let i = 0;
async function worker() {
  while (i < rows.length) await check(rows[i++]);
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(`\n${rows.length} links checked → ${OUT}`);
