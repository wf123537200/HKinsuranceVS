#!/usr/bin/env node
/**
 * validate-vector.mjs — 校验 ProductVector（data/vectors/<company>/<slug>.vector.json）
 *
 * 用法:
 *   node scripts/validate-vector.mjs <company-slug> <product-slug>
 *
 * 目标格式 = data/vectors/ 线上实际演进格式（product_vector_version "2.18"），
 * 前端消费路径：compare_profile（比较页）、display_features / feature_tags（产品页）。
 * 兼容原 v2.0 结构的文件（version "v2.0"）按旧规则校验 confidence/evidence。
 * 退出码: 0 = 通过, 1 = 有 error, 2 = 用法错误。
 */

import fs from 'node:fs';
import path from 'node:path';
import { checkQuote } from './lib/quote-check.mjs';

const args = process.argv.slice(2);
const fileArg = args.find((a) => a.startsWith('--file='));
let companySlug;
let productSlug;
let vectorPath;
if (fileArg) {
  vectorPath = path.resolve(fileArg.slice('--file='.length));
  productSlug = path.basename(vectorPath).replace(/\.vector(\.new)?\.json$/, '');
  companySlug = path.basename(path.dirname(vectorPath));
} else {
  [companySlug, productSlug] = args;
  if (!companySlug || !productSlug) {
    console.error('Usage: node scripts/validate-vector.mjs <company-slug> <product-slug>');
    console.error('   or: node scripts/validate-vector.mjs --file=<path/to/vector.json>');
    process.exit(2);
  }
  vectorPath = path.join(process.cwd(), 'data', 'vectors', companySlug, `${productSlug}.vector.json`);
}
if (!fs.existsSync(vectorPath)) {
  console.error(`Vector not found: ${vectorPath}`);
  process.exit(2);
}

const vector = JSON.parse(fs.readFileSync(vectorPath, 'utf-8'));
const errors = [];
const warnings = [];
const quoteStats = { checked: 0, exact: 0, fragment: 0, tolerant: 0, fail: 0, exempt: 0 };
const isModern = vector.product_vector_version === '2.18';
const isLegacyFormat = vector.product_vector_version === 'v2.0';

// ---------- 来源闸门 ----------
const GATE_PATH = path.join(process.cwd(), 'data', 'source-gate.json');
let gate = null;
if (!fs.existsSync(GATE_PATH)) {
  errors.push('缺少 data/source-gate.json，无法校验来源闸门');
} else {
  try {
    gate = JSON.parse(fs.readFileSync(GATE_PATH, 'utf-8'));
  } catch (e) {
    errors.push(`data/source-gate.json 解析失败: ${e.message}`);
  }
}
const gateRecord = gate && gate.products ? gate.products[productSlug] : null;
const legacyRecord = gate && gate.legacy_unverified ? gate.legacy_unverified[productSlug] : null;
const isGated = !!gateRecord;
const isLegacyGate = !!legacyRecord;

// 已过闸的向量，所有通用警告升级为错误；存量向量保持警告。
function warn(message) {
  if (isGated) errors.push(message);
  else warnings.push(message);
}

// 词汇表基线：存量向量用过的 compare_profile 键。已过闸向量的新键必须有证据。
const legacyKeys = new Set();
const vectorsRoot = path.join(process.cwd(), 'data', 'vectors');
if (fs.existsSync(vectorsRoot)) {
  for (const company of fs.readdirSync(vectorsRoot)) {
    const dir = path.join(vectorsRoot, company);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.vector.json')) continue;
      const slug = file.replace('.vector.json', '');
      if (gate && gate.products && gate.products[slug]) continue;
      try {
        const v = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
        for (const k of Object.keys(v.compare_profile || {})) legacyKeys.add(k);
      } catch {
        /* ignore malformed other vectors here; they are validated separately */
      }
    }
  }
}

// ---------- 顶层 ----------
if (!isModern && !isLegacyFormat) errors.push(`product_vector_version 非法: ${vector.product_vector_version}（应为 "2.18" 或 "v2.0"）`);
for (const k of ['base', 'core', 'modules', 'comparison_flags', 'source_trace', 'extraction_meta', 'compare_profile']) {
  if (vector[k] === undefined) errors.push(`缺少顶层 "${k}"`);
}

// ---------- base ----------
const base = vector.base ?? {};
if (!base.product_name) errors.push('base.product_name 缺失');
if (!base.category) errors.push('base.category 缺失');
if (!['critical_illness', 'savings'].includes(base.category)) errors.push(`base.category 非法: ${base.category}`);
if (!base.company_slug && !base.company) warn('base.company_slug/company 缺失');
if (!base.region) warn('base.region 缺失');
if (!base.slug) warn('base.slug 缺失');
if (base.slug && base.slug !== productSlug) warn(`base.slug (${base.slug}) 与文件名 (${productSlug}) 不一致`);
if (base.company_slug && base.company_slug !== companySlug) warn(`base.company_slug (${base.company_slug}) 与目录 (${companySlug}) 不一致`);
if (isModern && !base.product_name_zh_cn) warn('base.product_name_zh_cn 缺失（建议）');
if (isModern && !base.local_pdf_path) warn('base.local_pdf_path 缺失（应为 /pdfs/<slug>.pdf）');
else if (isModern && base.local_pdf_path && !/^\/?pdfs\//.test(base.local_pdf_path)) {
  warn(`base.local_pdf_path 格式建议 /pdfs/<slug>.pdf，当前 ${base.local_pdf_path}`);
}

// ---------- core ----------
const core = vector.core ?? {};
if (base.category === 'critical_illness') {
  if (!core.critical_illness_core) errors.push('category=critical_illness 但 core.critical_illness_core 为空');
  if (core.savings_core != null) warn('category=critical_illness 但 savings_core 不为 null');
}
if (base.category === 'savings') {
  if (!core.savings_core) errors.push('category=savings 但 core.savings_core 为空');
  if (core.critical_illness_core != null) warn('category=savings 但 critical_illness_core 不为 null');
}

// ---------- compare_profile ----------
const cp = vector.compare_profile ?? {};
if (vector.compare_profile === undefined) {
  // 已在顶层报过，不再重复
} else {
  if (cp.product_category && cp.product_category !== base.category) warn('compare_profile.product_category 与 base.category 不一致');
  for (const k of ['policy_term', 'premium_terms', 'entry_age_summary', 'currencies', 'risk_summary']) {
    if (cp[k] === undefined) warn(`compare_profile.${k} 缺失`);
  }
  if (base.category === 'critical_illness') {
    for (const k of ['covered_illness_total', 'major_illness_count', 'early_stage_illness_count',
      'major_illness_payout_summary', 'has_multiple_claims']) {
      if (cp[k] === undefined) warn(`compare_profile.${k} 缺失（重疾类建议）`);
    }
  }
  if (base.category === 'savings') {
    for (const k of ['has_guaranteed_cash_value', 'has_non_guaranteed_bonus', 'bonus_type_summary']) {
      if (cp[k] === undefined) warn(`compare_profile.${k} 缺失（储蓄类建议）`);
    }
  }
  // 文本字段长度 ≤60（registry maxLength）
  const textFields = ['policy_term', 'entry_age_summary', 'bonus_type_summary', 'major_illness_payout_summary', 'early_stage_payout_summary', 'death_benefit_summary', 'risk_summary_text'];
  for (const k of textFields) {
    if (typeof cp[k] === 'string' && cp[k].length > 80) warn(`compare_profile.${k} 长度 ${cp[k].length} 超过建议值 60`);
  }
  for (const [k, v] of Object.entries(cp)) {
    if (k.endsWith('_summary') && typeof v === 'string' && v.length > 60) {
      warn(`compare_profile.${k} 长度 ${v.length} 超过 60 字（registry maxLength）`);
    }
  }
  // 运营字段/过程噪声不应出现在新抽取的 compare_profile 中
  for (const k of ['market_attention', 'priority', '_v2_12_removed_fields', 'ci_precision_extraction_status']) {
    if (k in cp) warn(`compare_profile.${k} 不应输出（运营字段/过程噪声，入库阶段处理）`);
  }
  // 数字字段禁止写中文描述串
  for (const [k, v] of Object.entries(cp)) {
    if (/(_percent|_count|_start_year|_interval_years|_days|_years|_total)$/.test(k) && typeof v === 'string' && /[年月%倍次天]/.test(v)) {
      warn(`compare_profile.${k} 应为 number，当前是中文描述串: ${v.slice(0, 40)}`);
    }
  }
}

// ---------- product_features / feature_tags / display_features ----------
if (isModern) {
  if (!Array.isArray(vector.product_features)) warn('product_features 建议为数组（可为空）');
  else for (const [i, f] of vector.product_features.entries()) {
    if (!f.feature_id) warn(`product_features[${i}] 缺 feature_id`);
    if (!f.feature_name) warn(`product_features[${i}] 缺 feature_name`);
    if (f.availability === undefined) warn(`product_features[${i}] 缺 availability`);
    if (f.evidence_quote === undefined || f.evidence_quote === '') warn(`product_features[${i}] 缺 evidence_quote（PDF 原文证据）`);
  }
  if (!Array.isArray(vector.feature_tags)) warn('feature_tags 建议为字符串数组（可为空）');
  if (!Array.isArray(vector.display_features)) warn('display_features 建议为数组（产品页特色卡片数据源，可为空）');
  else {
    if (vector.display_features.length < 4 || vector.display_features.length > 7) {
      warn(`display_features 应为 4-7 条，当前 ${vector.display_features.length} 条`);
    }
    for (const [i, d] of vector.display_features.entries()) {
      if (!d.title || !d.summary) warn(`display_features[${i}] 缺 title/summary`);
      if (d.source_paths && !Array.isArray(d.source_paths)) warn(`display_features[${i}].source_paths 应为数组`);
    }
  }
}

// ---------- comparison_flags ----------
if (vector.comparison_flags !== undefined && typeof vector.comparison_flags !== 'object') {
  errors.push('comparison_flags 必须是对象');
}
if (isModern && vector.comparison_flags && typeof vector.comparison_flags === 'object') {
  const flagKeys = ['has_guaranteed_cash_value', 'has_non_guaranteed_bonus',
    'has_partial_withdrawal', 'has_regular_withdrawal', 'has_policy_loan',
    'supports_currency_switch', 'supports_policy_split', 'supports_change_insured',
    'supports_second_insured', 'supports_second_policyholder',
    'has_multiple_claims', 'has_cancer_multiple_claims', 'has_heart_stroke_multiple_claims', 'has_icu_benefit'];
  const missing = flagKeys.filter((k) => !(k in vector.comparison_flags));
  if (missing.length) warn(`comparison_flags 缺 ${missing.length} 键: ${missing.join(', ')}`);
}

// ---------- source_trace ----------
const st = vector.source_trace ?? {};
if (isModern) {
  if (!st.source_pdf) errors.push('source_trace.source_pdf 缺失');
  if (!st.extraction_confidence) errors.push('source_trace.extraction_confidence 缺失');
  if (st.extraction_confidence && !['high', 'medium', 'low'].includes(st.extraction_confidence)) {
    errors.push(`extraction_confidence 非法: ${st.extraction_confidence}`);
  }
  if (!st.source_url) {
    warn('source_trace.source_url 缺失（必须能回溯到官网 PDF）');
  } else {
    const host = (() => { try { return new URL(st.source_url).hostname.toLowerCase(); } catch { return ''; } })();
    const pageUrl = st.source_page_url || '';
    const pageHost = (() => { try { return new URL(pageUrl).hostname.toLowerCase(); } catch { return ''; } })();
    const officialHosts = (gate && gate.official_hosts) || [];
    const isOfficial = (h) => officialHosts.some((x) => h === x || h.endsWith('.' + x));
    if (!isOfficial(host) && !isOfficial(pageHost)) {
      warn(`source_trace.source_url 不是官网域名: ${host || st.source_url}`);
    }
  }
  if (!st.source_pdf_sha256) warn('source_trace.source_pdf_sha256 缺失（用于校验 PDF 未被替换）');
  if (!Array.isArray(st.missing_fields)) errors.push('source_trace.missing_fields 必须是数组');
  if (!st.field_evidence || typeof st.field_evidence !== 'object') {
    warn('source_trace.field_evidence 缺失或非对象（重要字段应给 PDF 证据）');
  } else {
    for (const [fieldPath, ev] of Object.entries(st.field_evidence)) {
      if (!ev || (!ev.quote && !ev.pages)) warn(`field_evidence.${fieldPath} 缺 quote/pages`);
      if (ev && ev.confidence && !['high', 'medium'].includes(ev.confidence)) {
        warn(`field_evidence.${fieldPath}.confidence 非法: ${ev.confidence}（应为 high/medium）`);
      }
    }
  }

  // ---------- 闸门记录强制比对 ----------
  if (gate) {
    if (isGated) {
      if (gateRecord.matched !== true) {
        errors.push('来源闸门记录未通过身份核验（matched != true）');
      }
      if (gateRecord.sha256 !== st.source_pdf_sha256) {
        errors.push(`闸门 SHA 与向量不一致：gate=${gateRecord.sha256} vector=${st.source_pdf_sha256}`);
      }
    } else if (isLegacyGate) {
      warnings.push('存量向量未过来源闸门（legacy_unverified）；重抽前必须先跑 scripts/verify-source-gate.mjs');
    } else {
      errors.push('未过来源闸门：data/source-gate.json 没有该 slug 的记录，先跑 scripts/verify-source-gate.mjs');
    }
  }

  // ---------- 新增 compare_profile 键必须有证据 ----------
  if (isGated) {
    for (const k of Object.keys(cp)) {
      if (legacyKeys.has(k)) continue;
      const ev = st.field_evidence && st.field_evidence[`compare_profile.${k}`];
      if (!ev) {
        errors.push(`compare_profile.${k} 是新增键，但 field_evidence 没有对应证据`);
      }
    }
  }

  // ---------- 引文核对（仅已过闸向量） ----------
  if (isGated) {
    const textPath = path.join(process.cwd(), 'logs', 'pdf-text', companySlug, `${productSlug}.txt`);
    if (!fs.existsSync(textPath)) {
      warnings.push('没有 PDF 文本，跳过引文核对（先跑 scripts/dump-pdf-text.mjs）');
    } else {
      const pdfText = fs.readFileSync(textPath, 'utf-8');
      const recordQuote = (where, quote, exempt) => {
        const r = checkQuote(quote, pdfText);
        quoteStats.checked++;
        quoteStats[r.level]++;
        if (r.level === 'tolerant') {
          warnings.push(`${where} 引文的数字无法从文本层核对，须按页面图像核对并标 note`);
        } else if (r.level === 'fail') {
          const message = `${where} 引文未在 PDF 文本中找到：${r.missing.join(' | ').slice(0, 160)}`;
          if (exempt) { quoteStats.fail--; quoteStats.exempt++; warnings.push(message + '（已标注按页面图像核对）'); }
          else errors.push(message);
        }
      };
      for (const [i, f] of (vector.product_features || []).entries()) {
        if (!f.evidence_quote) continue;
        const exempt = typeof f.evidence_note === 'string' && f.evidence_note.includes('图像');
        recordQuote(`product_features[${i}]`, f.evidence_quote, exempt);
      }
      for (const [fieldPath, ev] of Object.entries(st.field_evidence || {})) {
        if (!ev || !ev.quote) continue;
        const exempt = typeof ev.note === 'string' && ev.note.includes('图像');
        recordQuote(`field_evidence.${fieldPath}`, ev.quote, exempt);
      }
    }
  }
} else {
  if (!st.source_pdf) errors.push('source_trace.source_pdf 缺失');
  if (!st.confidence) errors.push('source_trace.confidence 缺失');
  if (!Array.isArray(st.missing_fields)) errors.push('source_trace.missing_fields 必须是数组');
  if (!st.evidence || typeof st.evidence !== 'object') errors.push('source_trace.evidence 必须是对象');
}

// ---------- extraction_meta ----------
const em = vector.extraction_meta ?? {};
if (!em.extracted_at) warn('extraction_meta.extracted_at 缺失');
if (isModern && !em.method) warn('extraction_meta.method 缺失（建议注明抽取方式）');
if (isLegacyFormat) {
  if (!em.extraction_type) warn('extraction_meta.extraction_type 缺失');
  if (!em.review_status) warn('extraction_meta.review_status 缺失');
}

// ---------- 报告 ----------
console.log(`Vector: ${vectorPath}  (format: ${vector.product_vector_version})`);
if (errors.length) {
  console.log(`\n❌ ${errors.length} 个错误:`);
  for (const e of errors) console.log(`  [ERROR] ${e}`);
}
if (warnings.length) {
  console.log(`\n⚠️ ${warnings.length} 个警告:`);
  for (const w of warnings) console.log(`  [WARN] ${w}`);
}
if (isGated && quoteStats.checked) {
  console.log(
    `\n引文核对：${quoteStats.checked} 条 = 逐字 ${quoteStats.exact} + 分段 ${quoteStats.fragment} + 数字容差 ${quoteStats.tolerant}，未通过 ${quoteStats.fail}，图像豁免 ${quoteStats.exempt}`
  );
}
if (!errors.length && !warnings.length) console.log('\n✅ 全部通过，无警告。');
else if (!errors.length) console.log('\n✅ 校验通过（仅警告）。');
process.exit(errors.length ? 1 : 0);
