#!/usr/bin/env node
/**
 * dump-pdf-text.mjs — 把 PDF 逐页抽取为带页码标记的纯文本。
 *
 * 用法:
 *   node scripts/dump-pdf-text.mjs <pdf路径> [--engine=auto|pdfjs|mupdf]
 *
 * 输出: logs/pdf-text/<父目录名>/<文件名>.txt，页码标记格式:
 *   === [PAGE 3] ===
 *
 * 引擎策略（--engine=auto，默认）:
 *   1. pdfjs-dist legacy（与 lib/pdf/extractPdfText.ts 同引擎）
 *   2. 若中文字符密度过低（部分 CJK 字体缺 ToUnicode 映射，pdfjs
 *      无法解码），自动回退 MuPDF 引擎（mupdf npm 包，PyMuPDF 同内核），
 *      它能直接解析字体内部 cmap，实测可完整抽取此类 PDF。
 */

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const engineArg = (args.find((a) => a.startsWith('--engine=')) ?? '--engine=auto')
  .split('=')[1];
const pdfPath = path.resolve(args.find((a) => !a.startsWith('--')) ?? '');
if (!pdfPath.endsWith('.pdf') || !fs.existsSync(pdfPath)) {
  console.error('Usage: node scripts/dump-pdf-text.mjs <path/to/file.pdf> [--engine=auto|pdfjs|mupdf]');
  process.exit(1);
}

const companySlug = path.basename(path.dirname(pdfPath));
const productSlug = path.basename(pdfPath, '.pdf');
const buffer = fs.readFileSync(pdfPath);
if (buffer.length === 0) {
  console.error(`PDF file is empty: ${pdfPath}`);
  process.exit(1);
}

// ---------- pdfjs 引擎 ----------
async function extractWithPdfjs() {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  // CJK 字体的 ToUnicode 映射需要 cmaps 资源；不给 cMapUrl 会导致中文全部丢失。
  // pdfjs 要求 URL 形式（file:// + 正斜杠 + 尾斜杠）
  const { pathToFileURL } = await import('node:url');
  const cMapsDir = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'cmaps');
  const stdFontsDir = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'standard_fonts');
  const doc = await pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    ...(fs.existsSync(cMapsDir) ? { cMapUrl: pathToFileURL(cMapsDir).href + '/', cMapPacked: true } : {}),
    ...(fs.existsSync(stdFontsDir) ? { standardFontDataUrl: pathToFileURL(stdFontsDir).href + '/' } : {}),
  }).promise;

  let out = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(' ').trim();
    out += `=== [PAGE ${i}] ===\n${pageText}\n\n`;
  }
  doc.destroy();
  return { text: out.trim(), pages: doc.numPages, engine: 'pdfjs-dist' };
}

// ---------- mupdf 引擎 ----------
async function extractWithMupdf() {
  const mupdf = await import('mupdf');
  const doc = mupdf.Document.openDocument(buffer, 'application/pdf');
  const n = doc.countPages();
  let out = '';
  for (let i = 0; i < n; i++) {
    const page = doc.loadPage(i);
    out += `=== [PAGE ${i + 1}] ===\n${page.toStructuredText().asText()}\n\n`;
    page.destroy();
  }
  doc.destroy();
  return { text: out.trim(), pages: n, engine: 'mupdf' };
}

// ---------- 质量评估：中文字符数 ----------
function hanCount(s) {
  return (s.match(/[\u4e00-\u9fff]/g) ?? []).length;
}

let result = null;
if (engineArg === 'pdfjs') {
  result = await extractWithPdfjs();
} else if (engineArg === 'mupdf') {
  result = await extractWithMupdf();
} else {
  // auto: 先 pdfjs；中文字符密度不足则回退 mupdf
  result = await extractWithPdfjs();
  const len = result.text.length;
  if (len > 0 && hanCount(result.text) / len < 0.1 && hanCount(result.text) < 500) {
    console.error(`[engine] pdfjs 抽取质量不足 (${result.text.length} chars, ${hanCount(result.text)} han) — 回退 mupdf 引擎`);
    const fallback = await extractWithMupdf();
    if (hanCount(fallback.text) > hanCount(result.text)) {
      result = fallback;
    }
  }
}

const out = result.text;
if (out.length < 50) {
  console.error(`PDF text is too short (${out.length} chars). 可能是扫描件/图片型 PDF，无法抽取。`);
  process.exit(2);
}

const outDir = path.join(process.cwd(), 'logs', 'pdf-text', companySlug);
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, `${productSlug}.txt`);
fs.writeFileSync(outPath, out, 'utf-8');

console.log(`engine: ${result.engine}`);
console.log(`pages: ${result.pages}`);
console.log(`chars: ${out.length}`);
console.log(`output: ${outPath}`);
