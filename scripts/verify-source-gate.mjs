#!/usr/bin/env node
/**
 * verify-source-gate.mjs — 产品来源闸门（官方链接实测 + PDF 身份核验）
 *
 * 用法:
 *   node scripts/verify-source-gate.mjs <batch.json> [--write] [--overwrite]
 *   node scripts/verify-source-gate.mjs --all [--write]
 *
 * batch.json 是数组，每项:
 *   { slug, company, official_page, official_pdf_url, expected_names: [...], scope }
 *   可选 visual_check: { matched_name, page }（文本层无法核验、已人工看页面图像时填写）
 *
 * 通过条件:
 *   1. official_pdf_url 实测 HTTP 200 + %PDF + 完整下载（有 Content-Length 时字节数一致）。
 *   2. 前 3 页文本里出现 expected_names 中的至少一个产品名。
 *   3. 普通下载被拦时，用本机 Playwright Chromium 在官网页面内 fetch 重试。
 *
 * 结果写入 data/source-gate.json（--write）。校验器 scripts/validate-vector.mjs
 * 会强制比对这里的 SHA 与 source_url。
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const GATE_PATH = path.join(ROOT, "data", "source-gate.json");
const PDF_INBOX = path.join(ROOT, "logs", "pdf-inbox");
const TEXT_DIR = path.join(ROOT, "logs", "pdf-text");
const GATE_PNG_DIR = path.join(ROOT, "logs", "pdf-gate");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const positional = args.filter((a) => !a.startsWith("--"));
const write = flags.has("--write");
const overwrite = flags.has("--overwrite");
const all = flags.has("--all");

function fail(message) {
  console.error(`ERROR ${message}`);
  process.exit(1);
}

function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

const WS_RE = new RegExp("[\s\u0000-\u001f\u007f\u00a0\u200b\u2028\u2029\u3000\ufeff]+", "g");

function norm(s) {
  return String(s == null ? "" : s)
    .normalize("NFKC")
    .replace(WS_RE, "");
}

function readJson(file) {
  if (!fs.existsSync(file)) fail(`找不到 ${file}`);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function officialHosts(gate) {
  return gate.official_hosts || [];
}

function isOfficialHost(host, hosts) {
  return hosts.some((x) => host === x || host.endsWith("." + x));
}

async function fetchBytes(url, referer, timeoutMs = 90000) {
  const res = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "user-agent": UA,
      accept: "application/pdf,*/*",
      referer: referer || new URL(url).origin + "/",
    },
  });
  const buf = Buffer.from(await res.arrayBuffer());
  return {
    status: res.status,
    type: res.headers.get("content-type") || "",
    contentLength: Number(res.headers.get("content-length") || 0),
    buf,
  };
}

function chromiumPath() {
  if (process.env.PLAYWRIGHT_CHROMIUM_PATH && fs.existsSync(process.env.PLAYWRIGHT_CHROMIUM_PATH)) {
    return process.env.PLAYWRIGHT_CHROMIUM_PATH;
  }
  const home = process.env.HOME || process.env.USERPROFILE || "";
  const roots = [
    path.join(home, "AppData", "Local", "ms-playwright"),
    path.join(home, "Library", "Caches", "ms-playwright"),
    path.join(home, ".cache", "ms-playwright"),
  ];
  const names = ["chrome-win64/chrome.exe", "chrome-win/chrome.exe", "chrome-linux/chrome", "chrome-mac/Chromium.app/Contents/MacOS/Chromium"];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    for (const dir of fs.readdirSync(root)) {
      if (!/^chromium-\d+$/.test(dir)) continue;
      for (const name of names) {
        const p = path.join(root, dir, name);
        if (fs.existsSync(p)) return p;
      }
    }
  }
  return null;
}

async function fetchViaBrowser(pdfUrl, officialPage) {
  const exe = chromiumPath();
  if (!exe) throw new Error("找不到 Playwright Chromium；设置 PLAYWRIGHT_CHROMIUM_PATH 后重试");
  const browser = await chromium.launch({
    headless: false,
    executablePath: exe,
    args: ["--disable-blink-features=AutomationControlled"],
  });
  try {
    const context = await browser.newContext({
      acceptDownloads: true,
      locale: "zh-HK",
      userAgent: UA,
    });
    const page = await context.newPage();
    try {
      await page.goto(officialPage, { waitUntil: "domcontentloaded", timeout: 45000 });
    } catch {
      // 官网页面打不开不阻止 fetch，留在同源页面里再试一次
      try {
        await page.goto(new URL(pdfUrl).origin, { waitUntil: "domcontentloaded", timeout: 30000 });
      } catch {
        /* ignore */
      }
    }
    await page.waitForTimeout(2500);
    const b64 = await page.evaluate(async (u) => {
      const r = await fetch(u, { credentials: "include" });
      if (!r.ok) return "HTTP " + r.status;
      const b = await r.blob();
      return await new Promise((resolve) => {
        const fr = new FileReader();
        fr.onloadend = () => resolve(fr.result);
        fr.readAsDataURL(b);
      });
    }, pdfUrl);
    if (typeof b64 === "string" && b64.startsWith("data:application/pdf")) {
      return Buffer.from(b64.split(",")[1], "base64");
    }
    throw new Error(`浏览器内 fetch 失败: ${String(b64).slice(0, 100)}`);
  } finally {
    await browser.close();
  }
}

function validateDownload(result) {
  if (result.status !== 200) return `HTTP ${result.status}`;
  if (result.buf.length < 10000) return `文件过小 (${result.buf.length} bytes)`;
  if (result.buf.subarray(0, 4).toString("latin1") !== "%PDF") return "缺少 %PDF 文件头";
  if (result.contentLength && result.contentLength !== result.buf.length) {
    return `下载不完整：Content-Length ${result.contentLength}，实际 ${result.buf.length}`;
  }
  return null;
}

function readPdfText(company, slug) {
  const file = path.join(TEXT_DIR, company, `${slug}.txt`);
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file, "utf8");
}

function firstPages(text, count = 3) {
  const parts = String(text).split(/=== \[PAGE (\d+)\] ===/);
  const pages = [];
  for (let i = 1; i < parts.length; i += 2) {
    const n = Number(parts[i]);
    if (n <= count) pages.push({ page: n, text: parts[i + 1] || "" });
  }
  return pages;
}

function identityCheck(text, expectedNames, visualCheck) {
  if (visualCheck && visualCheck.matched_name) {
    return {
      matched: true,
      matchedName: visualCheck.matched_name,
      page: visualCheck.page || null,
      method: "manual_page_image",
    };
  }
  if (!text) return { matched: false, reason: "PDF 文本抽取为空" };
  for (const p of firstPages(text, 3)) {
    for (const name of expectedNames) {
      if (norm(p.text).includes(norm(name))) {
        return { matched: true, matchedName: name, page: p.page, method: "pdf_text_first_pages" };
      }
    }
  }
  return { matched: false, reason: "前 3 页未出现预期产品名" };
}

async function pageLinkCheck(officialPage, pdfUrl) {
  if (!officialPage) return "unknown";
  try {
    const res = await fetch(officialPage, {
      redirect: "follow",
      signal: AbortSignal.timeout(30000),
      headers: { "user-agent": UA, accept: "text/html,*/*" },
    });
    if (!res.ok) return `page-http-${res.status}`;
    const html = await res.text();
    const file = path.basename(new URL(pdfUrl).pathname);
    return html.includes(pdfUrl) || html.includes(file) ? "yes" : "no";
  } catch {
    return "unknown";
  }
}

async function processEntry(entry, gate) {
  const { slug, company, official_page, official_pdf_url, expected_names, scope } = entry;
  const result = {
    slug,
    company,
    ok: false,
    sha256: null,
    pageCount: null,
    identity: null,
    linkCheck: "unknown",
    error: null,
  };
  try {
    if (!slug || !company || !official_pdf_url || !official_page) {
      throw new Error("缺少 slug/company/official_page/official_pdf_url");
    }
    if (!Array.isArray(expected_names) || expected_names.length === 0) {
      throw new Error("expected_names 不能为空");
    }
    const pdfHost = new URL(official_pdf_url).hostname.toLowerCase();
    const pageHost = new URL(official_page).hostname.toLowerCase();
    if (!isOfficialHost(pdfHost, officialHosts(gate)) && !isOfficialHost(pageHost, officialHosts(gate))) {
      throw new Error(`来源不是官网域名: pdf=${pdfHost} page=${pageHost}`);
    }

    let download = null;
    let how = "direct";
    try {
      download = await fetchBytes(official_pdf_url, official_page);
    } catch (e) {
      result.error = `直接下载失败: ${e.message}`;
    }
    if (download && validateDownload(download)) {
      result.error = validateDownload(download);
      download = null;
    }
    if (!download) {
      how = "browser";
      const buf = await fetchViaBrowser(official_pdf_url, official_page);
      download = { status: 200, type: "application/pdf", contentLength: buf.length, buf };
      const bad = validateDownload(download);
      if (bad) throw new Error(`浏览器重试失败: ${bad}`);
    }

    result.sha256 = sha256(download.buf);
    result.bytes = download.buf.length;

    const dir = path.join(PDF_INBOX, company);
    fs.mkdirSync(dir, { recursive: true });
    const pdfPath = path.join(dir, `${slug}.pdf`);
    if (fs.existsSync(pdfPath)) {
      const old = fs.readFileSync(pdfPath);
      const oldSha = sha256(old);
      if (oldSha !== result.sha256) {
        if (!overwrite) {
          throw new Error(`本地已有不同文件 ${pdfPath}（sha ${oldSha.slice(0, 8)}），确认要替换时加 --overwrite`);
        }
        fs.writeFileSync(`${pdfPath}.bak-${oldSha.slice(0, 8)}`, old);
      }
    }
    fs.writeFileSync(pdfPath, download.buf);

    const dump = spawnSync("node", ["scripts/dump-pdf-text.mjs", pdfPath], {
      cwd: ROOT,
      encoding: "utf8",
    });
    if (dump.status !== 0 && dump.status !== 2) {
      throw new Error(`文本抽取失败: ${(dump.stderr || "").slice(0, 120)}`);
    }
    const text = readPdfText(company, slug);
    result.pageCount = text ? (text.match(/=== \[PAGE \d+\] ===/g) || []).length : null;
    result.identity = identityCheck(text, expected_names, entry.visual_check);
    if (!result.identity.matched) {
      // 留一份前 3 页图像，方便人工核验
      for (let p = 1; p <= 3; p++) {
        spawnSync("node", ["scripts/render-pdf-page.mjs", pdfPath, String(p), path.join(GATE_PNG_DIR, `${slug}-p${p}.png`)], {
          cwd: ROOT,
          encoding: "utf8",
        });
      }
      throw new Error(`身份核验失败: ${result.identity.reason}；页面图像已写入 logs/pdf-gate/`);
    }
    result.linkCheck = await pageLinkCheck(official_page, official_pdf_url);
    result.ok = true;
    result.how = how;
    result.record = {
      company,
      expected_names,
      matched: true,
      matched_name: result.identity.matchedName,
      page: result.identity.page,
      method: result.identity.method,
      scope: scope || "單一產品",
      checked_on: new Date().toISOString().slice(0, 10),
      official_page,
      official_pdf_url,
      sha256: result.sha256,
    };
  } catch (e) {
    result.error = e.message;
  }
  return result;
}

function saveGate(gate, results) {
  const products = gate.products || {};
  const legacy = gate.legacy_unverified || {};
  for (const r of results) {
    if (!r.ok) continue;
    products[r.slug] = r.record;
    delete legacy[r.slug];
  }
  const sort = (obj) =>
    Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
  const next = {
    ...gate,
    updated: new Date().toISOString().slice(0, 10),
    products: sort(products),
    legacy_unverified: sort(legacy),
  };
  fs.writeFileSync(GATE_PATH, JSON.stringify(next, null, 2) + "\n");
  console.log(`\n已写入 ${GATE_PATH}（products=${Object.keys(next.products).length}, legacy=${Object.keys(next.legacy_unverified).length}）`);
}

const gate = readJson(GATE_PATH);
if (!gate.products || !gate.legacy_unverified) fail("source-gate.json 结构不完整");

let entries = [];
if (all) {
  entries = Object.entries(gate.products).map(([slug, rec]) => ({
    slug,
    company: rec.company,
    official_page: rec.official_page,
    official_pdf_url: rec.official_pdf_url,
    expected_names: rec.expected_names,
    scope: rec.scope,
  }));
  if (!entries.length) fail("source-gate.json 里没有可复核的 products");
} else {
  const batchPath = positional[0];
  if (!batchPath) fail("用法: node scripts/verify-source-gate.mjs <batch.json> [--write] | --all [--write]");
  entries = readJson(path.resolve(batchPath));
  if (!Array.isArray(entries)) fail("batch.json 必须是数组");
}

const results = [];
for (const entry of entries) {
  process.stdout.write(`checking ${entry.slug} ... `);
  const r = await processEntry(entry, gate);
  results.push(r);
  if (r.ok) {
    console.log(`OK bytes=${r.bytes} pages=${r.pageCount} name=${r.identity.matchedName} p${r.identity.page} link=${r.linkCheck} via=${r.how}`);
  } else {
    console.log(`FAIL ${r.error}`);
  }
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (write) saveGate(gate, results);
process.exit(failed.length ? 1 : 0);
