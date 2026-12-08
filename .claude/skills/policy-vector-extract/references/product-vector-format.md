# ProductVector 目标格式（data/vectors/ 线上实际格式，2.18）

> 结构样本：`data/vectors/aia-hk/aia-essence-on-your-side.vector.json`（重疾）、
> `data/vectors/prudential-hk/prudential-prime-eternity.vector.json`（储蓄）。
> 前端消费：比较页读 `compare_profile`（经 lib/vectors/getVectorValue.ts 按注册表路径取值）；
> 产品页特色卡片读 `display_features` + `feature_tags`；风险提示读 `compare_profile.risk_summary`。
> 校验：`node scripts/validate-vector.mjs <company> <slug>`
> 写新向量前，建议先打开同公司同类别的一个现有向量对照着写。
> **对齐铁则：字段名只能从本文档词汇表取；PDF 披露的每项保障都必须落在
> compare_profile 或 product_features 中，不得遗漏。**

顶层键（顺序固定）：

```json
{
  "product_vector_version": "2.18",
  "base": { },
  "core": { "critical_illness_core": null, "savings_core": null },
  "modules": { },
  "compare_profile": { },
  "product_features": [ ],
  "feature_tags": [ ],
  "comparison_flags": { },
  "source_trace": { },
  "extraction_meta": { },
  "display_features": [ ]
}
```

## base

| 字段 | 类型 | 说明 |
|---|---|---|
| product_id / slug | string | 等于产品 slug（=文件名去 .vector.json） |
| product_name | string | 重抽已有产品：**继承旧向量值**；新产品：官方名 |
| product_name_en | string\|null | 官方英文名 |
| company_slug | string | 等于目录名 |
| company_name | string | 公司中文名 |
| region | string | `"Hong Kong"` / `"Mainland China"` |
| category | string | `"critical_illness"` / `"savings"` |
| category_zh | string | `"重疾险"` / `"储蓄险"` |
| subcategory | string\|null | 与同公司同类别现有向量一致 |
| policy_currency | string[] | ISO 代码 |
| policy_term | string\|null | `"终身"` 等（简体） |
| premium_term | string[]\|null | `["一次性","5年",...]`（简体） |
| entry_age | string\|null | 完整投保年龄说明（简体） |
| payment_mode | object\|null | 与现有向量结构一致 |
| local_pdf_path | string | `/pdfs/<slug>.pdf`（R2 key 为 `pdfs/<slug>.pdf`；不要用 `public/pdfs-by-company/`） |
| source_pdf_filename | string | |
| is_hot_discussed | boolean | 重抽已有产品继承旧值 |
| market_attention | string\|null | 重抽已有产品继承旧值 |
| product_name_zh_cn / product_name_zh_hk | string | 简体 / 繁体名（重抽继承旧值） |
| display_name | string | 通常=product_name_zh_cn |

## core（压缩版，紧凑字段）

重疾 `core.critical_illness_core`（储蓄产品此键为 null）：
```json
{ "covered_illness_total": 59, "major_illness_count": 58, "early_stage_illness_count": 1,
  "moderate_illness_count": null, "child_illness_count": null,
  "has_multiple_claims": true, "has_cancer_multiple_claims": true,
  "has_heart_stroke_multiple_claims": true, "has_icu_benefit": false }
```

储蓄 `core.savings_core`（重疾产品此键为 null）：
```json
{ "has_guaranteed_cash_value": true, "has_non_guaranteed_bonus": true,
  "bonus_types": ["复归红利","终期分红"],
  "highest_illustrated_irr": null, "guaranteed_irr": null,
  "highest_illustrated_return_multiple": 6.85,
  "has_partial_withdrawal": true, "has_policy_loan": true }
```

## modules（压缩版，五件套必须齐全）

```json
{
  "participating_savings_module": { "available": true, "bonus_types": ["复归红利","终期分红"] },
  "life_protection_module": { "has_death_benefit": true },
  "policy_liquidity_module": { "has_policy_loan": true, "has_partial_withdrawal": true, "has_regular_withdrawal": false },
  "policy_flexibility_module": { "supports_currency_switch": false, "supports_policy_split": false,
    "supports_change_insured": false, "supports_second_insured": false, "supports_second_policyholder": false },
  "use_case_module": null,
  "risk_module": { "risk_summary": ["风险提示1","风险提示2"] }
}
```

重疾产品含储蓄/分红成分 → participating_savings_module 照填；
储蓄产品含身故保障 → life_protection_module 照填；不适用 → null。

## 缺失值约定（对齐旧库主流，2026-11 修订）

| 字段类型 | 缺失/PDF 未提及时填 | 说明 |
|---|---|---|
| 布尔类（has_* / supports_*） | **`false`** | 与同公司同类别现有向量一致；旧库主流填 false，仅个别填 "not_disclosed_in_pdf"（仅当参照向量该字段恰为该值时才跟） |
| 文本展示类（*_summary 等） | **`null`** | 旧库主流是 null/省略，不再用「产品手册未明确说明。」 |
| 数值类（IRR/倍数/回本年/百分比） | `null` | 手册完全没有才 null |
| IRR/倍数/回本来自手册案例演算表 | 填数值，field_evidence 加 `"note": "brochure-calculated"`、confidence "medium" | |

- `guaranteed_irr` 只填手册明文的保证 IRR，非保证演示总 IRR 只能进
  `highest_illustrated_irr`，严禁互串。
- 枚举：重疾 `product_type="critical_illness"`；储蓄与同公司同类别现有向量一致
  （`"whole_life_savings"` 或 `"savings"`）；人民币一律 `"CNY"`。
- 运营字段 `market_attention` / `priority`：重抽已有产品继承旧值，新产品不产出。
- `is_hot_discussed` 抽取阶段一律 false，入库时由旧向量继承（盲抽无法知道旧值）。

## 字段类型规则（严格执行，2026-11 新增）

| 键后缀模式 | 类型 | 说明 |
|---|---|---|
| `*_start_year` / `*_interval_years` / `*_survival_period_years` / `*_days` | **number** | 第几个保单周年 / 年数 / 天数；如 `bonus_lock_in_start_year: 10`，禁止写"第10个保单周年日起"（描述放对应 *_summary） |
| `*_percent` / `*_count` / `*_max_percent` / `*_total` | **number** | 数字本身，不带 % 号；如 `upgrade_benefit_percent: 50` |
| `has_*` / `supports_*` / `is_*` | **boolean** | 未提及填 false |
| `*_summary` / `*_range`（如 bonus_lock_in_percent_range） | string | 中文描述（简体） |

**每个保障数字必须同时落数字字段**：PDF 明文的比例/年数/次数，除了写进
*_summary 文本，必须填对应的数字字段（如首10年升级50% → `upgrade_benefit_percent: 50`；
总保障860% → `max_total_claim_percent: 860`），不能只留在文本里。

### 上限口径三条铁律（2026-11 验证后新增，易错）

1. **总上限要合并附加延伸**：`max_total_claim_percent` 是产品**全部保障**的合计上限，
   不是仅危疾部分。PDF 封面/宣传页通常写「合共高达 X%」，以该数为准；若正文拆成
   「危疾总额 1000%」+「人寿延伸 100%」，则总上限 = 1100，不是 1000。
2. **区分「组别合计上限」与「单项上限」**：`cancer_claim_max_percent` /
   `heart_stroke_claim_max_percent` 等填**该组别自身**可赔上限。若 PDF 的 X%
   是「癌症 2 次 + 心脏/中风 2 次」的**合计**上限（如 400%），绝不可挂到单项键；
   单项上限 = 次数 × 每次比例（如 2×100% = 200），合计值放
   `multiple_claim_total_extra_percent` 或 `multiple_claim_group_limits_summary`。
3. **推导值必须标注**：回本年/年数若由年龄轴或年份相减得出（PDF 只印 breakeven
   标记未印具体年数），数值可填，但 field_evidence 必须加 `"note": "derived"`，
   禁止伪装成明文（明文演算才用 "brochure-calculated"）。

## 类别交叉规则（2026-11 新增）

- **重疾产品含分红/储蓄成分**（有特别红利/保证现金价值/保单贷款/部分提取等）→
  compare_profile 必须同时填储蓄类键：has_guaranteed_cash_value, has_non_guaranteed_bonus,
  bonus_types, bonus_type_summary, has_partial_withdrawal, has_policy_loan, has_death_benefit。
- `compare_profile.product_category` 是英文枚举：`"critical_illness"` / `"savings"`，
  禁止填中文。
- `base.subcategory` 必填：储蓄 → `"savings"`；重疾 → `"critical_illness"`
  （或细分如 `"participating_critical_illness"`，与 PDF 实际相符）。

## compare_profile（比较页数据源，最重要的块）

**只输出 PDF 披露到的适用字段**（旧库即如此，非全键输出）。
键名必须从下方词汇表取，禁止自造；词汇表确实没有的全新保障类型才可新增
snake_case 键，且必须在 field_evidence 中给依据。

### 公共字段
product_category, product_type, company_slug, product_slug,
policy_term, premium_terms(string[]), entry_age_summary(≤60字),
currencies(string[]), risk_summary(string[]，产品页风险提示直接展示),
minimum_premium_summary, minimum_sum_assured_summary,
highest_illustrated_irr, guaranteed_irr, highest_illustrated_return_multiple,
illustrated_break_even_year, guaranteed_break_even_year,
investment_allocation_summary, equity_allocation_max_percent

### 储蓄类
has_guaranteed_cash_value, has_non_guaranteed_bonus,
bonus_types / bonus_type_summary, bonus_declaration_summary,
has_bonus_lock_in, bonus_lock_in_summary, bonus_lock_in_percent_range, bonus_lock_in_start_year,
has_bonus_unlock, bonus_unlock_summary, bonus_unlock_start_year,
has_value_protection_account, value_protection_account_summary,
has_partial_withdrawal, partial_withdrawal_summary,
has_regular_withdrawal, regular_withdrawal_summary,
has_policy_loan, policy_loan_summary, policy_loan_max_percent, premium_discount_summary,
supports_currency_switch, currency_switch_summary, currency_switch_start_year,
supports_policy_split, policy_split_summary, policy_split_start_year,
supports_change_insured, change_insured_summary,
supports_second_insured, second_insured_summary,
supports_second_policyholder, second_policyholder_summary,
has_death_benefit, death_benefit_summary, death_benefit_percent, death_benefit_premium_percent,
death_total_max_percent, death_total_max_summary, death_benefit_first_10_year_percent,
has_death_benefit_payment_option, death_benefit_payment_summary,
family_extra_death_benefit_percent, accidental_death_benefit_percent, accidental_death_benefit_summary,
has_beneficiary_flexible_option, beneficiary_option_summary,
has_terminal_illness_benefit, terminal_illness_summary

### 重疾类 — 疾病计数与核心赔付
covered_illness_total(number), major_illness_count, moderate_illness_count,
early_stage_illness_count, child_illness_count,
major_illness_payout_percent, major_illness_payout_summary,
moderate_illness_payout_percent, moderate_illness_payout_summary,
early_stage_payout_percent, early_stage_payout_summary,
early_stage_special_payout_percent, early_stage_special_payout_summary,
early_risk_payout_percent, early_risk_payout_summary,
child_illness_payout_percent, child_illness_payout_summary,
child_growth_payout_percent, child_growth_payout_summary,
severe_child_illness_payout_percent, critical_child_extra_percent, critical_child_extra_summary,
max_total_claim_percent, max_claim_count_summary, death_benefit_percent

### 重疾类 — 多次赔付
has_multiple_claims, multiple_claim_interval_years, multiple_claim_waiting_period_summary,
multiple_claim_survival_period_required, multiple_claim_survival_period_days,
multiple_claim_age_limit_next_birthday, multiple_claim_age_limit_summary,
multiple_claim_per_claim_percent, multiple_claim_per_claim_summary,
multiple_claim_first_two_percent, multiple_claim_later_percent,
multiple_claim_total_extra_percent, multiple_claim_total_extra_summary,
multiple_claim_group_limits_summary, major_extra_after_early_max_percent,
premium_waiver_claim_threshold_percent

⚠️ 细则：PDF 写「无需存活期」→ `multiple_claim_survival_period_days: 0`、
`multiple_claim_survival_period_required: false`（要填，不要省略）。
延伸保障按疾病组别设上限的（如 5 组别各 200%/100%），必须落对应数字键：
`cancer_claim_max_percent`（癌症组）、`heart_stroke_claim_max_percent`（心脏中风组）、
`neurodegenerative_claim_max_percent`（脑退化/柏金逊组）、
`organ_function_claim_max_percent`（主要器官及功能组）、
`other_disease_claim_max_percent`（其他组）——逐组对照 PDF 组别表，别想当然；
另有 `cancer_claim_cap_summary`（癌症次数/上限/间隔汇总句）与
`multiple_claim_group_limits_summary`（组别限额汇总句）两个文本键也要填。

### 重疾类 — 癌症专项
has_cancer_multiple_claims, cancer_claim_count, cancer_claim_max_percent,
cancer_claim_additional_percent, cancer_multiple_claim_interval_years,
cancer_claim_summary, cancer_claim_cap_summary,
cancer_treatment_extra_percent, cancer_treatment_extra_condition_summary,
cancer_treatment_extra_claim_count_per_cancer_claim, cancer_treatment_extra_claim_total_count,
specified_cancer_extra_percent, specified_cancer_extra_summary,
persistent_cancer_cash_summary, persistent_cancer_cash_monthly_percent,
persistent_cancer_cash_annual_percent, persistent_cancer_cash_annual_upgraded_percent,
immediate_cancer_cash_monthly_percent, immediate_cancer_cash_total_percent,
terminal_cancer_treatment_summary, terminal_cancer_treatment_cap_percent,
overseas_cancer_treatment_daily_percent, infertility_treatment_percent

### 重疾类 — 心脏/中风专项
has_heart_stroke_multiple_claims, heart_stroke_claim_summary, heart_stroke_claim_count_total,
heart_stroke_claim_max_percent, heart_stroke_claim_additional_percent,
heart_stroke_new_event_required, heart_stroke_new_event_summary,
heart_stroke_cash_summary, heart_stroke_cash_monthly_percent, stroke_rehab_cash_monthly_percent

### 重疾类 — ICU
has_icu_benefit, icu_benefit_summary, icu_benefit_percent,
icu_benefit_overseas_percent, icu_benefit_overseas_summary,
icu_benefit_level1_percent, icu_benefit_level2_percent

### 重疾类 — 升级/附加/服务/保费豁免
upgrade_benefit_percent, upgrade_benefit_summary, upgrade_benefit_older_percent,
extra_benefit_percent, extra_benefit_summary,
extra_three_disease_benefit_percent, extra_three_disease_benefit_summary,
triple_ci_guard_payout_percent, triple_ci_guard_summary, three_disease_extra_medical_cap_percent,
major_medical_care_percent, major_medical_care_summary, extended_major_medical_care_percent,
organ_function_claim_max_percent, other_disease_claim_max_percent,
neurodegenerative_claim_max_percent, neurodegenerative_annuity_summary,
neurodegenerative_annuity_annual_percent, neurodegenerative_annuity_start_after_years,
dementia_annuity_annual_percent, parent_child_guard_percent,
early_stage_premium_waiver, major_claim_premium_waiver, family_premium_waiver_summary,
post_claim_status_summary, survival_period_summary, healthcare_service_summary

### 禁止输出的键
`market_attention`、`priority`（运营字段，重抽继承旧值）、
`_v2_12_removed_fields`、`ci_precision_extraction_status`（过程噪声）。

缺失值规则见上方「缺失值约定」。
字段定义以 `data/compare-field-registry-v2.21.json`（critical_illness_fields 64 条 /
savings_fields 28 条，含 valueType 与 advantageRule）为准。

> **注册表 ≠ 抽取词汇表**：注册表 85 个字段只是比较页的展示子集；上文的 180 键是
> 抽取覆盖范围。PDF 披露但注册表没有的保障，仍应落在 compare_profile（或
> product_features），不要为了迎合注册表而删字段。
>
> 存量旧向量里还能看到 `market_attention` / `priority` / `_v2_12_removed_fields` /
> `ci_precision_extraction_status`，那是历史遗留；**新抽取不要写**。

## product_features（特色功能，数组）

```json
{
  "feature_id": "policy_loan",
  "feature_name": "保单贷款",
  "category": "liquidity",
  "feature_type": "policy_option",
  "availability": true,
  "short_description": "≤120字说明",
  "detail_description": null,
  "trigger_condition": null, "benefit_amount": null, "benefit_limit": null,
  "waiting_period": null, "age_limit": null, "applicable_to": null,
  "affects_cash_value": null, "affects_death_benefit": null, "affects_premium": null,
  "affects_policy_status": null, "is_guaranteed": null, "is_contractual": null,
  "display_priority": 1,
  "compare_key": "policy_loan",
  "source_pages": [7],
  "evidence_quote": "PDF原文摘录",
  "extraction_quality": { "short_description_status": "normalized_complete" }
}
```

feature_id 沿用现有标签词汇（policy_loan, terminal_illness_benefit, premium_waiver,
accidental_death_benefit, bonus_lock_in, icu_benefit, policy_split, currency_switch,
neurodegenerative_annuity, healthcare_service, death_benefit_payment_option …）。
数量与顺序按 PDF 实际特色定，无需与旧向量对齐（对齐靠语义，不靠索引）。

## feature_tags（string[]）

如 `["policy_loan","death_benefit_payment_option","terminal_illness_benefit"]`。

## comparison_flags（布尔快查表，14 键全输出，值与 compare_profile/core 联动一致）

has_guaranteed_cash_value, has_non_guaranteed_bonus,
has_partial_withdrawal, has_regular_withdrawal, has_policy_loan,
supports_currency_switch, supports_policy_split, supports_change_insured,
supports_second_insured, supports_second_policyholder,
has_multiple_claims, has_cancer_multiple_claims, has_heart_stroke_multiple_claims, has_icu_benefit

## source_trace（2.18 版字段名）

```json
{
  "source_type": "official_pdf",
  "source_pdf": "<slug>.pdf",
  "source_pdf_path": "pdfs/<slug>.pdf",
  "source_url": "https://<公司官网域名>/...pdf",
  "source_page_url": "https://<公司官网>/产品页（CDN 文件时必填；官网直链时也建议填）",
  "source_kind": "official-link",
  "source_pdf_sha256": "<必填>",
  "page_count": 13,
  "text_length": 21402,
  "extraction_confidence": "high|medium|low",
  "missing_fields": [],
  "field_evidence": {
    "compare_profile.has_cancer_multiple_claims": {
      "source": "local_pdf", "page": null, "pages": [8],
      "quote": "PDF原文短摘",
      "confidence": "medium",
      "method": "agent_read",
      "note": "可选。文本层缺数字/乱码、已按页面图像核对时写「按页面图像核对」"
    }
  }
}
```

confidence 判定：核心可比较字段基本全部有 PDF 依据 → high；多数有依据但部分来自概括 → medium。
`field_evidence.*.confidence` 只允许 `high` / `medium`；不要用 `medium_high` 或 `low`。
`source_trace.extraction_confidence` 是整份向量的总置信度，仍可用 `high|medium|low`。

## extraction_meta

```json
{
  "extracted_at": "<ISO 日期>",
  "method": "agent_skill_v2.18: agent 按官方手册逐页阅读并结构化抽取",
  "schema_policy": "core comparable fields in compare_profile; special features in product_features[] and feature_tags[]"
}
```

## display_features（产品页特色卡片，数组，4-7 条）

```json
{ "title": "疾病覆盖广", "summary": "覆盖59种疾病，含58种重疾、1种早期疾病。",
  "category": "protection|savings|flexibility", "priority": 1,
  "source_tags": [], "source_paths": ["compare_profile.covered_illness_total"] }
```

按重要性排 priority。重抽已有产品时条目可按 PDF 重定，title/summary 用简体。

## 自检清单（写完 JSON 后过一遍）

1. PDF 披露的每个保障数字/条件，是否都能在 compare_profile 或 product_features 找到归属？
2. 用到的每个键名是否都在本文档词汇表中？
3. modules 五件套、comparison_flags 14 键是否齐全？
4. 所有 *_summary / risk_summary / bonus_types / policy_term / premium_terms 等展示值是否为简体？
5. 布尔缺失是否填 false（而非哨兵值/null）？文本缺失是否填 null？
6. guaranteed_irr 与 highest_illustrated_irr 是否严格区分？
7. 数字字段类型是否正确（*_start_year/*_percent/*_count 是 number，不是中文串）？
   每个保障数字是否同时落数字字段？
8. 重疾产品含储蓄成分时，compare_profile 储蓄类键是否已填？
   product_category 是否英文枚举？subcategory 是否已填？
9. compare_profile 是否混入了 `market_attention` / `priority` /
   `_v2_12_removed_fields` / `ci_precision_extraction_status`？（新抽取不应有）
10. `product_features` 每条是否都有 `evidence_quote`（PDF 原文）？
11. `display_features` 是否在 4-7 条之间？
12. 所有 `*_summary` 是否 ≤ 60 字？产品名是否以 PDF 封面官方名为准（zh_hk 繁体、
    zh_cn 仅繁简转写）？
13. `source_trace.source_url` / `source_page_url` 至少一个在保险公司官网域名下，
    `source_pdf_sha256` 已填；来源必须能在 `data/source-gate.json` 找到对应记录，
    SHA 与闸门记录一致。来源不是官网或没有闸门记录的向量不得入库。
