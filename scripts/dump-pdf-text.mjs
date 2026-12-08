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
 *   pdfjs-dist legacy 与 npm mupdf（PyMuPDF 同内核）都跑一遍，取中文字符更多的输出。
 *   pdfjs 对缺 ToUnicode 映射的 CJK 字体会整句丢字；mupdf 能直接解析字体内部 cmap。
 *   文本层出现无法解码的字符时脚本会提示 [quality]：这类 PDF 的数字要用
 *   scripts/render-pdf-page.mjs 渲染页面后人工核对。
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
  // auto: 两个引擎都跑，取中文字符更多的那个。
  // 部分 PDF 的字体缺 ToUnicode 映射，pdfjs 会整句丢字（总字数看着不少，句子却是残缺的），
  // 只按“中文字符密度”判断不会触发回退，所以不能只在密度过低时才试 mupdf。
  result = await extractWithPdfjs();
  let mupdfResult = null;
  try {
    mupdfResult = await extractWithMupdf();
  } catch (e) {
    console.error(`[engine] mupdf 不可用，沿用 pdfjs: ${e.message}`);
  }
  if (mupdfResult && hanCount(mupdfResult.text) > hanCount(result.text)) {
    console.error(`[engine] pdfjs ${hanCount(result.text)} 个汉字 / mupdf ${hanCount(mupdfResult.text)} 个汉字 — 采用 mupdf`);
    result = mupdfResult;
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
const undecodable = (out.match(/�/g) ?? []).length;
if (undecodable > 0) {
  console.error(`[quality] 文本层有 ${undecodable} 个无法解码的字符（常见于丢数字/缺字）：数字类字段必须用 scripts/render-pdf-page.mjs 渲染页面后人工核对`);
}
