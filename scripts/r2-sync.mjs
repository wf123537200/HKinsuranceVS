#!/usr/bin/env node
/**
 * r2-sync.mjs — 产品手册 PDF 上传 R2，并校验「R2 对象 = 向量抽取所用的那份 PDF」
 *
 * 用法（在仓库根目录执行）:
 *   node scripts/r2-sync.mjs upload <company>/<slug> [...] [--pdf=<路径>] [--force]
 *   node scripts/r2-sync.mjs verify  <company>/<slug> [...]      回读 R2 对象，SHA 与向量比对
 *   node scripts/r2-sync.mjs presign <slug> [...]                预签名 GET 实测（200/206 + application/pdf + %PDF）
 *   node scripts/r2-sync.mjs sweep                               全量：每个向量的 R2 对象 SHA = 向量 SHA
 *
 * 规则:
 *   - object key 固定 pdfs/<slug>.pdf（与 lib/pdf-key.ts 一致）。
 *   - upload 前校验本地文件：%PDF 开头，且 sha256 = 向量 source_trace.source_pdf_sha256，
 *     否则拒绝上传。--force 只用于向量尚未记录 SHA 的例外，并在上传后回读比对。
 *   - upload 后自动完整回读，再算一次 sha256。
 *   - 预签名实测一律用 GET（带 Range）。GET 签名不覆盖 HEAD，用 HEAD 会得到 403 的假警报。
 *   - 凭据从 .env.local 读取（其次 .env）；.env 里是 placeholder，不能用于上传。
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const args = process.argv.slice(2);
const command = args[0];
const flags = new Set(args.filter((a) => a.startsWith("--")));
const targets = args.slice(1).filter((a) => !a.startsWith("--"));
const flagValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};

function fail(message) {
  console.error(`ERROR ${message}`);
  process.exit(1);
}

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    }
  }
}

function createR2() {
  loadEnv();
  const account = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (
    !account ||
    !accessKeyId ||
    !secretAccessKey ||
    /placeholder/i.test(account + accessKeyId + secretAccessKey)
  ) {
    fail("R2 凭据未配置：真实值在 .env.local（.env 里是 placeholder）");
  }
  return {
    bucket: process.env.R2_BUCKET_NAME || "policy-vector-pdfs",
    client: new S3Client({
      region: "auto",
      endpoint: `https://${account}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    }),
  };
}

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

function allTargets() {
  const out = [];
  for (const company of fs.readdirSync("data/vectors")) {
    const dir = path.join("data/vectors", company);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith(".vector.json")) continue;
      out.push({ company, slug: file.replace(".vector.json", "") });
    }
  }
  return out.sort((a, b) => a.slug.localeCompare(b.slug));
}

function resolveTarget(input) {
  if (input.includes("/")) {
    const [company, slug] = input.split("/");
    return { company, slug };
  }
  const found = allTargets().find((t) => t.slug === input);
  if (!found) fail(`找不到向量: ${input}`);
  return found;
}

function vectorSha(t) {
  const file = path.join("data/vectors", t.company, `${t.slug}.vector.json`);
  if (!fs.existsSync(file)) fail(`向量不存在: ${file}`);
  const vector = JSON.parse(fs.readFileSync(file, "utf8"));
  const sha = vector.source_trace?.source_pdf_sha256;
  if (!sha) fail(`${t.slug} 的向量缺 source_trace.source_pdf_sha256，先过来源闸门`);
  return sha;
}

async function readObject(r2, slug) {
  const res = await r2.client.send(
    new GetObjectCommand({ Bucket: r2.bucket, Key: `pdfs/${slug}.pdf` }),
    { abortSignal: AbortSignal.timeout(180000) }
  );
  const bytes = Buffer.from(await res.Body.transformToByteArray());
  return { bytes, type: res.ContentType, sha: sha256(bytes) };
}

async function upload(r2, input) {
  const t = resolveTarget(input);
  const local = flagValue("--pdf") || path.join("logs", "pdf-inbox", t.company, `${t.slug}.pdf`);
  if (!fs.existsSync(local)) {
    fail(`找不到本地 PDF: ${local}（用 --pdf=<路径> 指定）`);
  }
  const body = fs.readFileSync(local);
  if (body.subarray(0, 4).toString("latin1") !== "%PDF") {
    fail(`${local} 不是 PDF（缺少 %PDF 文件头）`);
  }
  const want = vectorSha(t);
  const have = sha256(body);
  if (have !== want && !flags.has("--force")) {
    fail(
      `${t.slug} 本地 PDF SHA(${have.slice(0, 12)}) ≠ 向量记录(${want.slice(0, 12)})，拒绝上传。` +
        `先确认这份文件就是向量抽取所用的 PDF；确实要换文件时先重抽向量。`
    );
  }
  await r2.client.send(
    new PutObjectCommand({
      Bucket: r2.bucket,
      Key: `pdfs/${t.slug}.pdf`,
      Body: body,
      ContentType: "application/pdf",
    }),
    { abortSignal: AbortSignal.timeout(180000) }
  );
  const back = await readObject(r2, t.slug);
  const ok = back.sha === have;
  console.log(
    `${ok ? "OK      " : "MISMATCH"} upload ${t.slug} bytes=${back.bytes.length} local=${have.slice(0, 12)} r2=${back.sha.slice(0, 12)}`
  );
  return ok;
}

async function verify(r2, t) {
  const want = vectorSha(t);
  try {
    const got = await readObject(r2, t.slug);
    const ok = got.sha === want;
    console.log(
      `${ok ? "OK      " : "MISMATCH"} verify ${t.company}/${t.slug} r2=${got.sha.slice(0, 12)} vector=${want.slice(0, 12)}`
    );
    return ok;
  } catch (e) {
    console.log(`MISSING  verify ${t.company}/${t.slug} ${String(e.name || "")} ${String(e.message || e).slice(0, 80)}`);
    return false;
  }
}

async function presign(r2, slug) {
  const url = await getSignedUrl(
    r2.client,
    new GetObjectCommand({ Bucket: r2.bucket, Key: `pdfs/${slug}.pdf` }),
    { expiresIn: 120 }
  );
  const res = await fetch(url, { headers: { Range: "bytes=0-7" } });
  const head = Buffer.from(await res.arrayBuffer()).subarray(0, 4).toString("latin1");
  const type = res.headers.get("content-type") || "";
  const ok = (res.status === 206 || res.status === 200) && /application\/pdf/i.test(type) && head === "%PDF";
  console.log(`${ok ? "OK      " : "FAIL    "} presign ${slug} status=${res.status} type=${type}`);
  return ok;
}

async function runPool(items, worker, size = 4) {
  let i = 0;
  let failed = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const item = items[i++];
        if (!(await worker(item))) failed++;
      }
    })
  );
  return failed;
}

if (!["upload", "verify", "presign", "sweep"].includes(command)) {
  fail("用法: r2-sync.mjs <upload|verify|presign|sweep> <company>/<slug> [...] [--pdf=路径] [--force]");
}

const r2 = createR2();
let failed = 0;
let total = 0;

if (command === "presign") {
  if (targets.length === 0) fail("至少给一个 slug");
  for (const slug of targets) {
    total++;
    if (!(await presign(r2, slug))) failed++;
  }
} else if (command === "sweep") {
  const items = allTargets();
  total = items.length;
  failed = await runPool(items, (t) => verify(r2, t));
} else {
  if (targets.length === 0) fail(`至少给一个 company/slug`);
  for (const input of targets) {
    total++;
    const t = resolveTarget(input);
    const ok = command === "upload" ? await upload(r2, input) : await verify(r2, t);
    if (!ok) failed++;
  }
}

console.log(`\n${command}: ${total - failed}/${total} OK${failed ? `, ${failed} 个失败` : ""}  bucket=${r2.bucket}`);
process.exit(failed ? 1 : 0);
