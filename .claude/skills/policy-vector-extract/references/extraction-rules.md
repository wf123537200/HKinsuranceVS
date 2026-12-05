# 抽取规则（继承自原 GPT-4o 管线的 system prompt + 线上演进规则）

来源：`lib/vectors/prompts/extract-product-vector-v2.prompt.ts` 16 条规则
+ `data/compare-field-registry-v2.21.json`（字段注册表终版，v2.21 = v2.18 字段集
+ 两条语义注记）+ CHANGELOG 中 v2.15/2.16 清理政策
+ 线上 2.18 演进格式（见 product-vector-format.md）。

**版本口径（2026-11 确认）**：字段注册表终版 **v2.21**；向量 JSON 格式版本
**`product_vector_version: "2.18"`**（45 个线上向量全部如此，无更新格式）。
注册表 v2.21 相对 v2.18 字段零增删，仅新增两条语义注记（已并入本文档）。

## 2026-12-04 对齐补充（先读）

以下是与当前仓库实际状态对齐后的增量规则，优先级高于后文的旧描述。

0. **来源闸门（最高优先级）**
   - 只抽**保险公司官网**的 PDF；`source_url` 域名必须是该公司官网
     （aia.com.hk / prudential.com.hk / fwd.com.hk / manulife.com.hk /
     axa.com.hk / pingan.com / taikanglife.com / cpic.com.cn / newchinalife.com）。
   - **域名不够，链接必须实测可下载**：HTTP 200、`application/pdf`、`%PDF` 开头、
     完整下载，且 sha256 与已核验文件一致；否则视为未通过。
   - 本地归档（无 URL）、第三方站点（如 shenlanbao）、厂商 CDN 但拿不出
     官网页面跳转链的 PDF，一律视为**未验证**，不得新增产品或重抽入库。
   - 没有可实测下载的官网 PDF，宁可不做；不建 DB 行、不生成对比页。
   - `source_trace` 必须记录 `source_url`、`source_kind`、`source_pdf_sha256`。

1. **PDF 来源**
   - PDF 不放 `public/pdfs-by-company/`（目录不存在）；`public/pdfs/` 已被 gitignore。
   - 本地工作副本放 `logs/pdf-inbox/<company>/<slug>.pdf`；
     已核验池在 `logs/pdf-fetch-2026-12-04/upload-ready/pdfs/`。
   - 向量字段：`base.local_pdf_path = "/pdfs/<slug>.pdf"`、
     `base.source_pdf_filename = "<slug>.pdf"`；R2 key `pdfs/<slug>.pdf`。
2. **新增 / 重抽分流**
   - 新增产品：`add-product-from-vector.cjs`（需要 `meta.json`）。
   - 重抽已有产品：只产出 `vector.json`，用 `sync-vectors-to-db.cjs --apply` 入库；
     add-product 会拒绝已存在 slug。sync 会保留原 `isPublished` / `dataStatus`。
3. **compare_profile 禁止键**
   - 不要输出 `market_attention`、`priority`、`_v2_12_removed_fields`、
     `ci_precision_extraction_status`。前两个是运营字段，后两个是过程噪声。
4. **confidence 取值**
   - `source_trace.field_evidence.*.confidence` 只能是 `high` / `medium`。
   - 不再使用 `medium_high`；`low` 不进入采纳线（缺依据就不填该字段）。
5. **特色与展示**
   - `product_features` 每条必须有 `evidence_quote`（PDF 原文）。
   - `display_features` 必须 **4-7 条**；不足 4 条时优先从 PDF 主卖点补齐。
   - 所有 `*_summary` ≤ 60 字（与 compare registry maxLength 一致）。
6. **产品名**
   - `product_name_zh_hk` 用 PDF 封面官方繁体名；
   - `product_name_zh_cn` 只做繁→简转写，不做营销改写或凭印象翻译。
   - 官方名与旧向量中文名冲突时，以 PDF 为准，并在 extraction_meta 或 field_evidence
     留痕。
7. **字段注册表与词汇表的关系**
   - `compare-field-registry-v2.21.json` 只有 85 个字段（CI 64 + 储蓄 28，去重后），
     是**比较页展示子集**；`product-vector-format.md` 的 180 键是**抽取覆盖范围**。
     抽了但不展示的字段是正常的，不要为了迎合注册表而删字段。
8. **当前 PDF 库存与来源**
   - 45 行清单去重后 43 个产品，42 个有 PDF，1 个真缺（`taikang-zengduoduo`）。
   - 实测通过（官网链接可下载且 sha 一致）：**37 个产品**。
   - 不通过：`fwd-crisis-u-supporter`（官网文件已变）、
     `fwd-noble-fortune` / `manulife-prestige-achiever` / `cpic-evergreen-whole-life`（无 URL）、
     `pingan-fuli-20-ci`（深蓝保，不得新增）。
   - `axa-wealth-advance-savings-ii-ultimate` 曾把「盛利 II」文件挂在「安進 II」产品下，
     已换用官网 12 页 PDF 重抽，DB/R2 待更新。
   - `pingan-ruyi-quanneng-ci` 的 missing 行是重复登记，官方版
     `pingan-ruyi-quanneng-2025-ci` 已有。
   - 20 个是官网新版，重抽以新版为准。
   - 6 个新品 PDF 在 `logs/pdf-archive2/new-products/`，来源 URL 未记录，
     抽取前必须先补官网链接并实测下载。
9. **环境**
   - DB 脚本需要 Node 22（`better-sqlite3` ABI）；Node 24 会报
     `NODE_MODULE_VERSION 127 vs 137`。切 Node 22 或 `npm rebuild better-sqlite3`。
   - R2 变量名是 `R2_BUCKET_NAME`（不是 `R2_BUCKET`）。

## 16 条基本规则（原文翻译，必须遵守）

1. 只从提供的 PDF 文本提取信息。
2. 不推断、不编造缺失信息。
3. 字段找不到（PDF 未提及）：**布尔类**字段（has_* / supports_* 等）填 **`false`**，
   **文本展示类**填 **`null`**（2026-11 修订：对齐旧库主流分布；旧库仅个别布尔
   填 "not_disclosed_in_pdf"——仅当参照向量该字段恰为该值时才跟随）。
4. 不提供保险建议。
5. 不推荐购买任何产品。
6. 不给产品排名。
7. 严格区分保证利益与非保证利益。
8. 区分保障、储蓄、身故保障、流动性、灵活性、风险各模块。
9. 重疾产品含储蓄/分红成分 → 填 participating_savings_module。
10. 储蓄产品含身故保障/寿险成分 → 填 life_protection_module。
11. 每个重要字段给证据：页码 + 原文短摘。
12. 只输出合法 JSON。
13. 遵循线上 2.18 演进格式（见 product-vector-format.md）。
14. 不用 markdown 代码围栏包 JSON。
15. 除非 PDF 明确写出，不猜 IRR、回本年、收益率（细则见下方 IRR 政策）。
16. PDF 是中文就提取中文值；产品名中英文都给（如有）。

## v2.21 语义注记（两条，必须执行）

1. **PDF 置信度采纳线 ≥75%**：字段证据充分（原文明确、无歧义）→ field_evidence.confidence
   填 "high"；原文明确但版式残缺/需拼装推断 → "medium"（≥75% 可采纳）；找不齐依据 → 不填该字段。
2. **brochure-calculated 标注**：IRR / 回本年 / 回报倍数若来自手册**案例演算表**
   （非条款直接陈述的保证值），照常填数值，但对应 field_evidence 项加
   `"note": "brochure-calculated"`，confidence 填 "medium"。
   - `guaranteed_irr` 只填手册明文的保证 IRR；总 IRR（非保证演示）只能填
     `highest_illustrated_irr`，两者严禁互串（旧库 3 个向量把总 IRR 错标进
     guaranteed_irr，属已知错误）。

## IRR 政策（data/extraction-summary.md）

- 只有 PDF 明确含 IRR / 内部回报率字样才填 illustrated_irr / guaranteed_irr。
- 如果 PDF 只有"X 倍保费"演示 → 填 `highest_illustrated_return_multiple`，
  **不得换算成 IRR**。
- v2.21 放宽：实测 IRR / 回本年 / 演示回报字段若非直接给出，
  标注为"brochure-calculated"（手册测算），按上方第 2 条注记执行。

## 缺失值统一口径（2026-11 修订，对齐旧库主流）

- 布尔字段缺 → `false`；文本展示字段缺 → `null`。
- 优先使用明确事实；含糊的条款免责句不搬进核心展示字段。
- 不改写原始 evidence_quote（保留 PDF 原文）。
- 等待期字段不得混入赔付比例/上限（语义错位禁止）。

## 字段覆盖完整性（对齐原库，2026-11 新增）

- compare_profile 键名只能取自 product-vector-format.md 的词汇表
  （= 45 个线上向量 compare_profile 的全量并集，180 个实质键，按公共/储蓄/重疾分组）。
- **PDF 披露的每项保障都必须结构化落地**：先 compare_profile 词汇表，
  放不进的进 product_features。禁止只抽「核心字段」而丢掉 PDF 明文披露的
  专项保障数字（如升级保障%、人壽延伸、腦退化年金、红利锁定区间等）。
- 词汇表确实没有的全新保障类型才允许新增 snake_case 键，必须给 field_evidence。
- modules 五件套齐全；comparison_flags 14 键齐全且与 compare_profile/core 值联动一致。
- **数字字段类型**：`*_start_year`/`*_percent`/`*_count`/`*_interval_years`/`*_days` 等
  一律 number（如 `bonus_lock_in_start_year: 10`、`upgrade_benefit_percent: 50`），
  禁止写成中文描述串；描述放对应 *_summary。每个保障数字必须同时落数字字段。
- **重疾产品含分红/储蓄成分** → compare_profile 同时填储蓄类键
  （has_guaranteed_cash_value / has_non_guaranteed_bonus / bonus_types /
  bonus_type_summary / has_partial_withdrawal / has_policy_loan / has_death_benefit）。
- `compare_profile.product_category` 是英文枚举 critical_illness/savings；base.subcategory 必填。
- 重抽已有产品：base 名称/运营字段（market_attention、priority、is_hot_discussed）在
  **入库阶段**从旧向量继承，抽取阶段不产出/填 false；其余以 PDF 为准。

## 字段长度

compare_profile 文本字段 ≤ 60 字（registry maxLength）。
product_features.description ≤ 120 字。

## 枚举约定（对齐旧库实际分布）

- `product_type`：重疾 → `"critical_illness"`；储蓄/终身寿险 → 与同公司同类别
  现有向量保持一致（保诚/泰康/平安/新华/太保用 `"whole_life_savings"`，
  FWD/宏利用 `"savings"`）；无参照时用 `"whole_life_savings"`。
- 币种统一 ISO 代码，人民币一律 `"CNY"`（旧库 56 处全部 CNY，不用 RMB）。
- `market_attention` / `priority` 是运营字段，重抽不产出，入库时继承旧库/运营配置。

## 语言约定

- compare_profile **所有展示值一律简体中文**（站点比较页渲染语言）——包括 *_summary、
  risk_summary、bonus_types、policy_term、premium_terms、entry_age_summary 等；
  繁体 PDF 原文只保留在 field_evidence.quote 与 product_features.evidence_quote 中。
- 抽取值用 PDF 的语言（内地产品简体即所得）。
- product_name_zh_cn 用简体，product_name_zh_hk 用繁体（内地产品两者相同）。
- 货币用 ISO 代码（HKD/USD/CNY/GBP/EUR/SGD/AUD/CAD/MOP）。
- 数字：疾病数量等用 number 类型，不用字符串。

## 公司 slug 对照

| slug | 公司 |
|---|---|
| aia-hk | 友邦香港 |
| prudential-hk | 保诚香港 |
| manulife-hk | 宏利香港 |
| fwd-hk | 富卫香港 |
| axa-hk | 安盛香港 |
| ping-an | 平安 |
| taikang-life | 泰康 |
| cpic-life | 太保 |
| new-china-life | 新华保险 |

## 常见坑（来自 data/known-issues.csv 与 git 历史）

- entry_age、premium_terms 是历史最高频缺失字段，重点在 PDF 目录页/投保规则页找。
- AXA/FWD/部分内地公司 PDF 有 CDN 防盗链，需先确认 PDF 是官方完整版。
- ManuCentury（世纪传承）与 Genesis Centurion 是两个产品，不得混淆。
- 内地产品以官方中文名为主名（primary），英文名仅作 product_name_en。
