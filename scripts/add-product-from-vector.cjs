#!/usr/bin/env node
/**
 * add-product-from-vector.cjs — 无 AI 依赖的入库脚本。
 *
 * 读取 agent 产出的向量 + 元数据，完成原 add-product.ts 的第 5/6 步：
 *   1. 产品写入 products 表（dataStatus=manual_verified, isPublished=true）
 *   2. 写入 critical_illness_details / savings_details 摘要行
 *   3. 与同类别已发布产品生成 comparisons
 *   4. 更新 lib/translations.ts（产品名 + 摘要，三语）
 *   5. 更新 data/product-registry.json
 *
 * 用法:
 *   node scripts/add-product-from-vector.cjs --company=aia-hk --slug=aia-new-product [--dry-run]
 *
 * 只用于新增产品。重抽已有产品请用:
 *   node scripts/sync-vectors-to-db.cjs --apply
 * （sync 会更新 products 行，保留原 isPublished / dataStatus）
 *
 * 前置文件（由 agent 按 skill 流程生成）:
 *   data/vectors/<company>/<slug>.vector.json
 *   data/vectors/<company>/<slug>.meta.json
 *
 * meta.json 格式:
 * {
 *   "product_name_zh": "简体产品名",
 *   "product_name_zh_tw": "繁体产品名（可选，缺省用简体）",
 *   "product_name_en": "English Name",
 *   "category": "critical_illness" | "savings",
 *   "subcategory": null,
 *   "summary_zh": "一两句中文摘要",
 *   "summary_en": "One-two sentence English summary",
 *   "tags": ["tag1", "tag2", "tag3"],
 *   "region": "Hong Kong" | "Mainland China",
 *   "policy_currency": ["HKD", "USD"],
 *   "brochure_filename": "aia-new-product.pdf"
 * }
 *
 * 退出码: 0 成功 / 1 失败 / 2 用法或前置文件缺失
 */

const fs = require('node:fs');
const path = require('node:path');

// ---------- 参数 ----------
const args = {};
for (const a of process.argv.slice(2)) {
  if (a.startsWith('--')) {
    const [k, v] = a.slice(2).split('=');
    args[k] = v ?? true;
  }
}
const apply = !args['dry-run'];
const companySlug = args.company;
const productSlug = args.slug;
if (!companySlug || !productSlug) {
  console.error('Usage: node scripts/add-product-from-vector.cjs --company=<slug> --slug=<product-slug> [--dry-run]');
  process.exit(2);
}

// ---------- 数据库定位（与 lib/prisma.ts 的解析顺序对齐） ----------
function resolveDbPath() {
  if (process.env.DATABASE_PATH) return process.env.DATABASE_PATH;
  const candidates = [
    path.join(process.cwd(), 'prisma', 'dev.db'),
    path.join(process.cwd(), 'dev.db'),
    path.join(process.cwd(), '..', 'prisma', 'dev.db'),
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error('找不到 SQLite 数据库（prisma/dev.db）。请先 npx prisma db push。');
}

const dbPath = resolveDbPath();
const vectorPath = path.join(process.cwd(), 'data', 'vectors', companySlug, `${productSlug}.vector.json`);
const metaPath = path.join(process.cwd(), 'data', 'vectors', companySlug, `${productSlug}.meta.json`);

for (const [label, p] of [['vector', vectorPath], ['meta', metaPath]]) {
  if (!fs.existsSync(p)) {
    console.error(`缺少 ${label} 文件: ${p}`);
    process.exit(2);
  }
}

const vector = JSON.parse(fs.readFileSync(vectorPath, 'utf-8'));
const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));

if (!['critical_illness', 'savings'].includes(meta.category)) {
  console.error(`meta.category 非法: ${meta.category}`);
  process.exit(2);
}

const brochureFilename = meta.brochure_filename || `${productSlug}.pdf`;
// 与 R2/前端约定一致：localPdfPathToR2Key('/pdfs/<slug>.pdf') -> 'pdfs/<slug>.pdf'
const brochureUrl = `/pdfs/${brochureFilename}`;
const dbCategory = meta.category.toUpperCase(); // CRITICAL_ILLNESS | SAVINGS

console.log(`产品: ${meta.product_name_zh} (${meta.category})`);
console.log(`公司: ${companySlug}  slug: ${productSlug}`);
console.log(`brochure: ${brochureUrl}`);
console.log(`DB: ${path.resolve(dbPath)}  模式: ${apply ? 'APPLY(写入)' : 'DRY-RUN'}`);
console.log('');

const Database = require('better-sqlite3');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

let productId = null;

try {
  db.exec('BEGIN');

  // ---------- 1. 公司 ----------
  const company = db.prepare('select id, slug, name from companies where slug = ?').get(companySlug);
  if (!company) {
    throw new Error(`公司不存在: ${companySlug}。先插入 companies 行，或先跑 node scripts/sync-vectors-to-db.cjs --apply（会自动建公司）。`);
  }

  // ---------- 2. 产品（只处理新增；重抽已有产品请走 sync 脚本） ----------
  const existing = db.prepare('select id, slug from products where slug = ?').get(productSlug);
  if (existing) {
    throw new Error(`产品 slug 已存在: ${productSlug}（id=${existing.id}）。重抽已有产品请用: node scripts/sync-vectors-to-db.cjs --apply`);
  }

  const country = meta.region === 'Mainland China' ? 'China' : 'Hong Kong';
  const today = new Date().toISOString().split('T')[0];
  productId = `pv-${productSlug}-${Date.now().toString(36)}`;

  const summaryEn = meta.summary_en || meta.summary_zh;
  db.prepare(`
    insert into products (
      id, companyId, name, slug, displayName, region, country, category, subcategory,
      currency, supportedCurrencies, productStatus, brochureUrl, summary, tags,
      dataStatus, isPublished, manualDownloadVerified, manualDownloadNote, localPdfPath,
      sourceAccessedDate, createdAt, updatedAt
    ) values (
      @id, @companyId, @name, @slug, @displayName, @region, @country, @category, @subcategory,
      @currency, @supportedCurrencies, @productStatus, @brochureUrl, @summary, @tags,
      @dataStatus, @isPublished, @manualDownloadVerified, @manualDownloadNote, @localPdfPath,
      @sourceAccessedDate, @createdAt, @updatedAt
    )
  `).run({
    id: productId,
    companyId: company.id,
    name: meta.product_name_zh,
    slug: productSlug,
    displayName: meta.product_name_zh,
    region: meta.region || 'Hong Kong',
    country,
    category: dbCategory,
    subcategory: meta.subcategory || null,
    currency: (meta.policy_currency && meta.policy_currency[0]) || 'HKD',
    supportedCurrencies: JSON.stringify(meta.policy_currency || []),
    productStatus: 'active',
    brochureUrl,
    summary: summaryEn,
    tags: JSON.stringify(meta.tags || []),
    dataStatus: 'manual_verified',
    isPublished: 1,
    manualDownloadVerified: 1,
    manualDownloadNote: `Added via add-product-from-vector (agent skill) on ${today}`,
    localPdfPath: brochureUrl,
    sourceAccessedDate: today,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  console.log(`✅ products 已插入 (id=${productId})`);

  // ---------- 3. 详情摘要行 ----------
  const detailNote = 'Summary row created by add-product-from-vector. Detail fields live in the ProductVector JSON.';
  if (meta.category === 'critical_illness') {
    db.prepare('insert into critical_illness_details (id, productId, notes, createdAt, updatedAt) values (?, ?, ?, ?, ?)')
      .run(`cid-${Date.now().toString(36)}`, productId, detailNote, new Date().toISOString(), new Date().toISOString());
  } else {
    db.prepare('insert into savings_details (id, productId, notes, createdAt, updatedAt) values (?, ?, ?, ?, ?)')
      .run(`sid-${Date.now().toString(36)}`, productId, detailNote, new Date().toISOString(), new Date().toISOString());
  }
  console.log('✅ 详情摘要行已插入');

  // ---------- 4. comparisons（同类别、已发布且有向量） ----------
  // dataStatus 在不同库中可能是 verified / manual_verified；真正的上下线开关是
  // isPublished。比较页两侧都必须有向量，否则链接会 404，所以按向量文件过滤。
  const peerRows = db.prepare(`
    select p.id, p.slug, p.displayName, c.slug as companySlug
    from products p
    join companies c on c.id = p.companyId
    where p.category = ? and p.id != ? and p.isPublished = 1
  `).all(dbCategory, productId);
  const peers = peerRows.filter((p) =>
    fs.existsSync(path.join(process.cwd(), 'data', 'vectors', p.companySlug, `${p.slug}.vector.json`))
  );

  const insertComparison = db.prepare(`
    insert into comparisons (id, productAId, productBId, slug, basicSummary, createdAt, updatedAt)
    values (?, ?, ?, ?, ?, ?, ?)
  `);
  let compCount = 0;
  for (const other of peers) {
    const [aId, bId] = [productId, other.id].sort();
    const compSlug = [productSlug, other.slug].sort().join('-vs-');
    const dup = db.prepare('select id from comparisons where productAId = ? and productBId = ?').get(aId, bId);
    if (dup) continue;
    insertComparison.run(
      `cmp-${Date.now().toString(36)}-${compCount}`,
      aId, bId, compSlug,
      `Compare ${meta.product_name_zh} and ${other.displayName}.`,
      new Date().toISOString(), new Date().toISOString()
    );
    compCount++;
  }
  console.log(`✅ 生成比较 ${compCount} 组（同类别已发布 ${peers.length} 个）`);

  if (!apply) {
    db.exec('ROLLBACK');
    console.log('\n--- DRY RUN：已回滚，未写入任何数据 ---');
    process.exit(0);
  }
  db.exec('COMMIT');
} catch (err) {
  try { db.exec('ROLLBACK'); } catch { /* no tx */ }
  console.error(`❌ ${err.message}`);
  process.exit(1);
} finally {
  db.close();
}

// ---------- 5. lib/translations.ts ----------
const translationsPath = path.join(process.cwd(), 'lib', 'translations.ts');
let content = fs.readFileSync(translationsPath, 'utf-8');
const nameZhTw = meta.product_name_zh_tw || meta.product_name_zh;
if (!content.includes(`"${productSlug}"`)) {
  const nameEntry = `  "${productSlug}": { en: "${meta.product_name_en || meta.product_name_zh}", "zh-CN": "${meta.product_name_zh}", "zh-TW": "${nameZhTw}" },`;
  const nameMarker = content.indexOf('// Stroke count for Chinese characters');
  const nameClose = content.lastIndexOf('\n};', nameMarker);
  content = content.slice(0, nameClose + 1) + nameEntry + '\n' + content.slice(nameClose + 1);
  const summaryEntry = `  "${productSlug}": { en: "${meta.summary_en || meta.summary_zh}", "zh-CN": "${meta.summary_zh}", "zh-TW": "${meta.summary_zh_tw || meta.summary_zh}" },`;
  const summaryMarker = content.indexOf('export function translateProductSummary');
  const summaryClose = content.lastIndexOf('\n};', summaryMarker);
  content = content.slice(0, summaryClose + 1) + summaryEntry + '\n' + content.slice(summaryClose + 1);
  fs.writeFileSync(translationsPath, content, 'utf-8');
  console.log('✅ lib/translations.ts 已更新（产品名 + 摘要，三语）');
} else {
  console.log('⏭️ lib/translations.ts 已含该 slug，跳过');
}

// ---------- 6. product-registry.json ----------
const registryPath = path.join(process.cwd(), 'data', 'product-registry.json');
const registry = fs.existsSync(registryPath)
  ? JSON.parse(fs.readFileSync(registryPath, 'utf-8'))
  : { version: '1.0', products: [] };
if (!registry.products.some((p) => p.productSlug === productSlug)) {
  registry.products.push({
    productSlug,
    companySlug,
    productNameZh: meta.product_name_zh,
    productNameEn: meta.product_name_en,
    category: meta.category,
    pdfPath: brochureUrl,
    vectorPath: `data/vectors/${companySlug}/${productSlug}.vector.json`,
    addedAt: new Date().toISOString(),
    addedBy: 'add-product-from-vector (agent skill)',
  });
  fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2));
  console.log('✅ data/product-registry.json 已更新');
} else {
  console.log('⏭️ product-registry 已含该 slug，跳过');
}

console.log('\n✅ 全部完成。下一步：重启 dev server 验证页面。');
