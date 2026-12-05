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
const isModern = vector.product_vector_version === '2.18';
const isLegacy = vector.product_vector_version === 'v2.0';

// ---------- 顶层 ----------
if (!isModern && !isLegacy) errors.push(`product_vector_version 非法: ${vector.product_vector_version}（应为 "2.18" 或 "v2.0"）`);
for (const k of ['base', 'core', 'modules', 'comparison_flags', 'source_trace', 'extraction_meta', 'compare_profile']) {
  if (vector[k] === undefined) errors.push(`缺少顶层 "${k}"`);
}

// ---------- base ----------
const base = vector.base ?? {};
if (!base.product_name) errors.push('base.product_name 缺失');
if (!base.category) errors.push('base.category 缺失');
if (!['critical_illness', 'savings'].includes(base.category)) errors.push(`base.category 非法: ${base.category}`);
if (!base.company_slug && !base.company) warnings.push('base.company_slug/company 缺失');
if (!base.region) warnings.push('base.region 缺失');
if (!base.slug) warnings.push('base.slug 缺失');
if (base.slug && base.slug !== productSlug) warnings.push(`base.slug (${base.slug}) 与文件名 (${productSlug}) 不一致`);
if (base.company_slug && base.company_slug !== companySlug) warnings.push(`base.company_slug (${base.company_slug}) 与目录 (${companySlug}) 不一致`);
if (isModern && !base.product_name_zh_cn) warnings.push('base.product_name_zh_cn 缺失（建议）');
if (isModern && !base.local_pdf_path) warnings.push('base.local_pdf_path 缺失（应为 /pdfs/<slug>.pdf）');
else if (isModern && base.local_pdf_path && !/^\/?pdfs\//.test(base.local_pdf_path)) {
  warnings.push(`base.local_pdf_path 格式建议 /pdfs/<slug>.pdf，当前 ${base.local_pdf_path}`);
}

// ---------- core ----------
const core = vector.core ?? {};
if (base.category === 'critical_illness') {
  if (!core.critical_illness_core) errors.push('category=critical_illness 但 core.critical_illness_core 为空');
  if (core.savings_core != null) warnings.push('category=critical_illness 但 savings_core 不为 null');
}
if (base.category === 'savings') {
  if (!core.savings_core) errors.push('category=savings 但 core.savings_core 为空');
  if (core.critical_illness_core != null) warnings.push('category=savings 但 critical_illness_core 不为 null');
}

// ---------- compare_profile ----------
const cp = vector.compare_profile ?? {};
if (vector.compare_profile === undefined) {
  // 已在顶层报过，不再重复
} else {
  if (cp.product_category && cp.product_category !== base.category) warnings.push('compare_profile.product_category 与 base.category 不一致');
  for (const k of ['policy_term', 'premium_terms', 'entry_age_summary', 'currencies', 'risk_summary']) {
    if (cp[k] === undefined) warnings.push(`compare_profile.${k} 缺失`);
  }
  if (base.category === 'critical_illness') {
    for (const k of ['covered_illness_total', 'major_illness_count', 'early_stage_illness_count',
      'major_illness_payout_summary', 'has_multiple_claims']) {
      if (cp[k] === undefined) warnings.push(`compare_profile.${k} 缺失（重疾类建议）`);
    }
  }
  if (base.category === 'savings') {
    for (const k of ['has_guaranteed_cash_value', 'has_non_guaranteed_bonus', 'bonus_type_summary']) {
      if (cp[k] === undefined) warnings.push(`compare_profile.${k} 缺失（储蓄类建议）`);
    }
  }
  // 文本字段长度 ≤60（registry maxLength）
  const textFields = ['policy_term', 'entry_age_summary', 'bonus_type_summary', 'major_illness_payout_summary', 'early_stage_payout_summary', 'death_benefit_summary', 'risk_summary_text'];
  for (const k of textFields) {
    if (typeof cp[k] === 'string' && cp[k].length > 80) warnings.push(`compare_profile.${k} 长度 ${cp[k].length} 超过建议值 60`);
  }
  for (const [k, v] of Object.entries(cp)) {
    if (k.endsWith('_summary') && typeof v === 'string' && v.length > 60) {
      warnings.push(`compare_profile.${k} 长度 ${v.length} 超过 60 字（registry maxLength）`);
    }
  }
  // 运营字段/过程噪声不应出现在新抽取的 compare_profile 中
  for (const k of ['market_attention', 'priority', '_v2_12_removed_fields', 'ci_precision_extraction_status']) {
    if (k in cp) warnings.push(`compare_profile.${k} 不应输出（运营字段/过程噪声，入库阶段处理）`);
  }
  // 数字字段禁止写中文描述串
  for (const [k, v] of Object.entries(cp)) {
    if (/(_percent|_count|_start_year|_interval_years|_days|_years|_total)$/.test(k) && typeof v === 'string' && /[年月%倍次天]/.test(v)) {
      warnings.push(`compare_profile.${k} 应为 number，当前是中文描述串: ${v.slice(0, 40)}`);
    }
  }
}

// ---------- product_features / feature_tags / display_features ----------
if (isModern) {
  if (!Array.isArray(vector.product_features)) warnings.push('product_features 建议为数组（可为空）');
  else for (const [i, f] of vector.product_features.entries()) {
    if (!f.feature_id) warnings.push(`product_features[${i}] 缺 feature_id`);
    if (!f.feature_name) warnings.push(`product_features[${i}] 缺 feature_name`);
    if (f.availability === undefined) warnings.push(`product_features[${i}] 缺 availability`);
    if (f.evidence_quote === undefined || f.evidence_quote === '') warnings.push(`product_features[${i}] 缺 evidence_quote（PDF 原文证据）`);
  }
  if (!Array.isArray(vector.feature_tags)) warnings.push('feature_tags 建议为字符串数组（可为空）');
  if (!Array.isArray(vector.display_features)) warnings.push('display_features 建议为数组（产品页特色卡片数据源，可为空）');
  else {
    if (vector.display_features.length < 4 || vector.display_features.length > 7) {
      warnings.push(`display_features 应为 4-7 条，当前 ${vector.display_features.length} 条`);
    }
    for (const [i, d] of vector.display_features.entries()) {
      if (!d.title || !d.summary) warnings.push(`display_features[${i}] 缺 title/summary`);
      if (d.source_paths && !Array.isArray(d.source_paths)) warnings.push(`display_features[${i}].source_paths 应为数组`);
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
  if (missing.length) warnings.push(`comparison_flags 缺 ${missing.length} 键: ${missing.join(', ')}`);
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
    warnings.push('source_trace.source_url 缺失（必须能回溯到官网 PDF）');
  } else {
    const host = (() => { try { return new URL(st.source_url).hostname.toLowerCase(); } catch { return ''; } })();
    const pageUrl = st.source_page_url || '';
    const pageHost = (() => { try { return new URL(pageUrl).hostname.toLowerCase(); } catch { return ''; } })();
    const officialHosts = ['aia.com.hk', 'prudential.com.hk', 'fwd.com.hk', 'manulife.com.hk',
      'axa.com.hk', 'pingan.com', 'taikanglife.com', 'cpic.com.cn', 'newchinalife.com'];
    const isOfficial = (h) => officialHosts.some((x) => h === x || h.endsWith('.' + x));
    if (!isOfficial(host) && !isOfficial(pageHost)) {
      warnings.push(`source_trace.source_url 不是官网域名: ${host || st.source_url}`);
    }
  }
  if (!st.source_pdf_sha256) warnings.push('source_trace.source_pdf_sha256 缺失（用于校验 PDF 未被替换）');
  if (!Array.isArray(st.missing_fields)) errors.push('source_trace.missing_fields 必须是数组');
  if (!st.field_evidence || typeof st.field_evidence !== 'object') {
    warnings.push('source_trace.field_evidence 缺失或非对象（重要字段应给 PDF 证据）');
  } else {
    for (const [fieldPath, ev] of Object.entries(st.field_evidence)) {
      if (!ev || (!ev.quote && !ev.pages)) warnings.push(`field_evidence.${fieldPath} 缺 quote/pages`);
      if (ev && ev.confidence && !['high', 'medium'].includes(ev.confidence)) {
        warnings.push(`field_evidence.${fieldPath}.confidence 非法: ${ev.confidence}（应为 high/medium）`);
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
if (!em.extracted_at) warnings.push('extraction_meta.extracted_at 缺失');
if (isModern && !em.method) warnings.push('extraction_meta.method 缺失（建议注明抽取方式）');
if (isLegacy) {
  if (!em.extraction_type) warnings.push('extraction_meta.extraction_type 缺失');
  if (!em.review_status) warnings.push('extraction_meta.review_status 缺失');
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
if (!errors.length && !warnings.length) console.log('\n✅ 全部通过，无警告。');
else if (!errors.length) console.log('\n✅ 校验通过（仅警告）。');
process.exit(errors.length ? 1 : 0);
