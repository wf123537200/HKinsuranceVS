#!/usr/bin/env node
/**
 * render-pdf-page.mjs — 把 PDF 的某一页渲染成 PNG，供人工用 Read 工具目视核对。
 *
 * 用法:
 *   node scripts/render-pdf-page.mjs <pdf路径> <页码(从1开始)> [输出.png] [--scale=2.2]
 *
 * 用在文本层不可靠的 PDF：缺数字、乱码、表格被拆散时，数字必须看页面图像确认，
 * 并在对应的 field_evidence 条目加 note: "按页面图像核对"。
 */

import fs from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';

const args = process.argv.slice(2);
const positional = args.filter((a) => !a.startsWith('--'));
const scaleArg = args.find((a) => a.startsWith('--scale='));
const scale = scaleArg ? Number(scaleArg.split('=')[1]) : 2.2;

const [pdfPath, pageNoArg, outArg] = positional;
const pageNo = Number(pageNoArg);
if (!pdfPath || !Number.isInteger(pageNo) || pageNo < 1) {
  console.error('Usage: node scripts/render-pdf-page.mjs <file.pdf> <page(1-based)> [out.png] [--scale=2.2]');
  process.exit(2);
}
if (!fs.existsSync(pdfPath)) {
  console.error(`PDF not found: ${pdfPath}`);
  process.exit(2);
}

const doc = mupdf.Document.openDocument(fs.readFileSync(pdfPath), 'application/pdf');
if (pageNo > doc.countPages()) {
  console.error(`Page ${pageNo} out of range (document has ${doc.countPages()} pages)`);
  process.exit(2);
}
const page = doc.loadPage(pageNo - 1);
const pix = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB);
const out = outArg || path.join('logs', 'pdf-gate', `${path.basename(pdfPath, '.pdf')}-p${pageNo}.png`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, pix.asPNG());
console.log(`wrote ${out} ${pix.getWidth()}x${pix.getHeight()}`);
