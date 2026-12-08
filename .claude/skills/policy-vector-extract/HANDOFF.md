# Handoff：policy-vector-extract skill

> 2026-12-04 起 skill 源码归本仓库所有：`.claude/skills/policy-vector-extract/`（随代码一起版本管理）。
> 外部 `skill-package/` 与 WorkBuddy 安装副本是历史产物，**不再同步、不再作为来源**。

## 2026-12-08 状态（当前）

- 向量 66 个：22 个已过来源闸门（`data/source-gate.json` 的 `products`），
  44 个存量未过闸（`legacy_unverified`，无 `source_url`）。
- 生产库 66 个产品、全部发布、848 组对比；本机库 68 行（工作副本，与生产不一致）。
- `axa-wealth-advance-savings-ii-ultimate` 的 R2 对象已换成「安進 II」12 页手册，
  SHA `d8f569c8…`，与向量和官网下载一致。
- 新增脚本：`scripts/verify-source-gate.mjs`（闸门）、`scripts/r2-sync.mjs`
  （R2 上传/复核/预签名/sweep）、`scripts/render-pdf-page.mjs`（页面渲染）、
  `scripts/check-quotes.mjs` + `scripts/lib/quote-check.mjs`（引文核对）、
  `scripts/ingest-products.sh`（生产入库）。
- `scripts/validate-vector.mjs` 现在强制：闸门 SHA/官网 URL/身份核验、新增键证据、
  引文核对；已过闸向量 0 ERROR，剩余警告只来自数字需按页面图像核对。
- 引文修复：30 条引文改为 PDF 逐字子串；9 条数字类引文保留并标注
  「按页面图像核对」。22 个已过闸向量目前 0 ERROR。
- 存量债务：44 个存量向量仍有约 297 个警告（无来源、旧 confidence、禁止键、
  summary 超长等），重抽时按新规则清理。

## 2026-12-04 对齐记录（CC 修改后）

- **PDF 路径改正**：废弃 `public/pdfs-by-company/`（目录不存在，`public/pdfs/` 已 gitignore）。
  本地用 `logs/pdf-inbox/<company>/<slug>.pdf`；已核验池在
  `logs/pdf-fetch-2026-12-04/upload-ready/pdfs/`；R2 key `pdfs/<slug>.pdf`。
- **新增/重抽分流**：新增用 `add-product-from-vector.cjs`（需要 meta）；
  重抽已有产品用 `sync-vectors-to-db.cjs --apply`（保留 isPublished/dataStatus）。
- **脚本修复**：
  - `sync-vectors-to-db.cjs`：DB 路径自动找 `prisma/dev.db`；新插入状态改
    `manual_verified`（原为不存在的 `verified`）；更新时不再覆盖发布状态。
  - `add-product-from-vector.cjs`：`brochureUrl` 改为 `/pdfs/<slug>.pdf`；
    已存在 slug 时提示改用 sync。
  - `validate-vector.mjs`：新增禁止键、数字字段类型、summary 60 字、
    display_features 4-7、field_evidence confidence、14 个 comparison_flags 检查。
  - `package.json` 新增 `pdf:text`、`vectors:validate:file`、`vectors:sync`、
    `product:add:file`。
- **口径补齐**：重抽只产出 vector；confidence 只用 high/medium；compare_profile
  不写运营字段/过程噪声；产品名以 PDF 封面官方名为准；注册表 85 键是比较页展示
  子集，不是抽取词汇表。
- **PDF 库存**：43/45 已就绪；缺 `pingan-ruyi-quanneng-ci`、`taikang-zengduoduo`；
  20 个是官网新版；6 个新品 PDF 已就绪未建向量。
- **环境**：DB 脚本需 Node 22；Node 24 会报 better-sqlite3 ABI 不匹配。

## 2026-12-05 来源闸门（重要）

- **原则**：只做有保险公司官网 PDF 出处的产品；本地归档、第三方站点、
  无官网跳转链的 CDN 文件一律视为未验证，不得新增/入库。
- **现状（链接实测）**：45 行清单去重后 43 个产品；**37 个来源通过**
  （官网页面直链 + 200 + PDF + sha 一致），其余 6 个有问题。
- **AXA 已核清并修复**：`axa-loving-care-ci-enhanced` 通过（官网 Total Assure Plus
  页面直链愛唯守 PDF）；`axa-wealth-advance-savings-ii-ultimate` 原 PDF 是「盛利 II」，
  已换用官网「安進 II」12 页 PDF 并重抽，DB/R2 待更新。
- **其他问题**：`fwd-crisis-u-supporter` 官网文件已变；`fwd-noble-fortune`、
  `manulife-prestige-achiever` 无 URL；新华健康无忧无 PDF。
- **线上风险**：36 个已发布产品中 **4 个待处理**——FWD 2、宏利 1、新华 1。
- **新品 PDF**：`logs/pdf-archive2/new-products/` 的 6 个文件没有来源 URL，
  抽取前必须先补官网链接并实测下载。
- **落地**：SKILL Step 0 增加来源闸门；向量 `source_trace` 必填
  `source_url` / `source_kind` / `source_pdf_sha256`；`validate-vector.mjs`
  对缺失或非官网 URL 给出警告。

## 文件清单

| 文件 | 行数 | 作用 |
|---|---|---|
| `SKILL.md` | 约 230 | 6 步工作流 + Step 2 产出物要求 + 铁律 + 环境 |
| `references/product-vector-format.md` | 约 365 | 目标格式 + compare_profile 全量词汇表（180 键）+ 自检清单 12 项 |
| `references/extraction-rules.md` | 约 165 | 抽取规则：缺失口径、IRR 区分、上限口径三条铁律、2026-12-04 对齐补充 |

## 输出目标格式（不可改的部分）

- 输出 ProductVector JSON，`product_vector_version` 固定 `"2.18"`（2026-12 前的存量向量均如此）
- 字段定义参考 `data/compare-field-registry-v2.21.json`（字段集与 2.18 零增删，v2.21 只是规则终版）
- 顶层结构：`base` / `core.<category>_core`（另一个 core 为 null）/ `compare_profile` / `comparison_flags`（14 键）/
  `modules`（五件套）/ `product_features`（数组含 evidence_quote）/ `feature_tags` / `display_features`（4-7 条）/
  `source_trace.field_evidence`（{source, pages, quote, confidence}，采纳线 ≥75%）

## 已固化的关键口径（skill 调试成果，改之前先理解为什么）

1. **缺失值**：布尔 → `false`，文本 → `null`（对齐旧库主流；曾用 `"not_disclosed_in_pdf"` 哨兵值，已废弃）
2. **展示值一律简体中文**：compare_profile 所有 *_summary 等；繁体原文只出现在 field_evidence.quote
3. **类型规则**：`*_start_year` / `*_percent` / `*_count` 等数字字段必须是 number，禁止中文串；
   保障数字必须「数字字段 + summary」双落（如首10年升级50% → `upgrade_benefit_percent: 50`）
4. **类别交叉**：重疾产品含储蓄成分（保证现金价值/特别红利/保单贷款/部分提取）→ compare_profile 必须补 7 个储蓄键
   （has_guaranteed_cash_value / has_non_guaranteed_bonus / bonus_types / bonus_type_summary /
   has_partial_withdrawal / has_policy_loan / has_death_benefit）
5. **上限口径三条铁律**（独立审计抓出来的 2 个错误换来的）：
   - 总上限必须合并附加延伸（诚保一生：危疾 1000% + 人寿延伸 100% = 1100%，不是 1000）
   - 区分「组别合计上限」与「单项上限」（加护保 III：心脏/中风单项 200%，400% 是癌症+心脏中风合计）
   - 推导值必须标 `derived`（如回本年 = PDF 印的回本年龄 − 投保年龄）
6. **IRR 严禁互串**：`guaranteed_irr` 只填手册明文保证值；非保证演示总 IRR 填 `highest_illustrated_irr`；
   手册演算值（IRR/倍数/回本年）field_evidence 加 `"note": "brochure-calculated"`、confidence "medium"
7. **运营字段**（market_attention / priority / is_hot_discussed）：抽取阶段不产出/固定 false，入库阶段继承
8. **枚举**：product_category 用英文枚举（savings / critical_illness / ...）；人民币用 "CNY"

## 验证结论（4 个保诚样本，独立 agent 只依据 PDF 裁决）

- 可裁决 44 条硬冲突，skill 正确 42（95.5%）；skill 错 2 条（即上面铁律 5 的来历），已修正
- 与旧库字段覆盖率：信守明天 94% / 诚保一生 96% / 加护保 III 97% / 世誉财富 91%（剩余=运营字段+旧库 artifact）

## 配套工具（在 repo，路径均相对 D:\workspace\policy-vector.com\repo）

- `scripts/validate-vector.mjs` — 2.18 格式校验器
- `scripts/dump-pdf-text.mjs` — PDF→文本（pdfjs 缺 ToUnicode 抽不出中文时自动回退 npm mupdf；
  用法 `node scripts/dump-pdf-text.mjs <pdf> --engine=mupdf`，输出到 logs/pdf-text/<company>/<name>.txt）
- `logs/vector-audit/align-check-v2.mjs` — 与旧库向量逐字段对齐检查（覆盖率 + 缺失键）
- 旧库向量：`data/vectors/<company>/<slug>.vector.json`（2026-12-04 时 45 个；现 66 个，其中 44 个是存量，**盲抽审计时禁止读取**）
- 新品 PDF（6 个已就绪待抽）：`logs/pdf-archive2/new-products/{fwd-hk,aia-hk,prudential-hk,manulife-hk}/`

## 已知遗留问题（CC 可以此为重点）

1. 第一轮抽取的 5 个产品（aia 3 + fwd 1 + 信守明天初版）用了旧口径（哨兵值、字段覆盖窄），如需复用须按新规则重抽
2. `product_type` 枚举粒度：重抽用细枚举 vs 旧库粗枚举，尚未统一（待定）
3. compare_profile 展示值简繁已定简体，但产品名 zh_cn 转写规则未成文（目前是 agent 手动转写）
4. （2026-12-04 历史记录，现状见上方「2026-12-08 状态」）全量重抽剩余存量产品未开始；6 个新品 PDF 已就绪未抽取
