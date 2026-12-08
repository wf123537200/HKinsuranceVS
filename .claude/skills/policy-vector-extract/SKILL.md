---
name: policy-vector-extract
description: Policy Vector 保险产品向量抽取技能。从官方产品手册 PDF 抽取 ProductVector 结构化数据并入库（不依赖 OpenAI，由 agent 按原管线规则直接产出 JSON）。当用户要求"抽取产品向量/新增保险产品/解析产品 PDF/重抽产品/扩大产品池"时使用。适用仓库 D:\workspace\policy-vector.com\repo（policy-vector.com / HKinsuranceVS）。
---

# Policy Vector 产品向量抽取

从官方保险产品手册 PDF 抽取 ProductVector 结构化数据并入库到 policy-vector.com 站点。
原管线用 GPT-4o 抽取，本技能改为 **agent 自己按同样的规则读 PDF 文本、产出 JSON**，
复用仓库原生的校验与入库脚本，保证与现有 66 个向量格式一致。

## 总流程（6 步）

```
确认 PDF 来源 → 抽文本 → agent 产出 vector (+meta) → 校验 → 入库(新增/重抽分支) → 页面/R2 验证
```

### Step 0：确认输入（先过来源闸门）

- 仓库根目录：`D:\workspace\policy-vector.com\repo`
- **铁门：只做有官网 PDF 出处的产品。** 先看 PDF 的来源能否落到该公司官网
  （`source_url` 或 `source_page_url`）：
  `aia.com.hk`、`prudential.com.hk`、`fwd.com.hk`、`manulife.com.hk`、`axa.com.hk`、
  `pingan.com`、`taikanglife.com`、`cpic.com.cn`、`newchinalife.com`。
  - 本地归档（无 URL）、第三方站点（如 shenlanbao）、无法证明来自官网的 CDN 文件
    → 一律视为**未验证**，不得据此新增产品或重抽入库。
  - 厂商 CDN（如 AXA 的 prismic CDN）必须能给出官网页面链接或跳转链，否则同样按未验证处理。
  - **域名不够，链接必须实测可下载**：实际请求 `source_url`，确认 HTTP 200、
    `Content-Type: application/pdf`、文件以 `%PDF` 开头、完整下载，且 sha256 与
    `MANIFEST.csv` 记录的已核验 PDF 一致。403/404、HTML 落地页、下载中断、
    sha 不一致，都算未通过。
  - **PDF 身份核验（不能只看链接 200）**：下载到的 PDF 必须是这个产品，而不是同公司
    的其他手册。抽文本后检查封面/前两页是否出现产品中文名或英文名（系列小册子要写明
    覆盖的计划级别/附加险）。名称对不上、或只是同系列其他产品的册子，一律不通过。
  - **闸门由版本化脚本执行**：`node scripts/verify-source-gate.mjs <batch.json> --write`
    下载、校验完整性、做身份核验，并把记录写入 `data/source-gate.json`。
    `scripts/validate-vector.mjs` 会强制比对这里的 SHA 和官网 URL；没有闸门记录的新向量
    直接报 ERROR。旧的 `postcheck.py` / `identity-check.json` 已废弃，不要再依赖。
  - **分批原则**：按公司均衡数量，优先香港；整批全部过闸门后才开始抽取，
    任何一份未通过就不纳入该批。
  - **来源口径**：`source_url` 或 `source_page_url` 至少一个在官网域名下；厂商 CDN
    （如 AXA prismic）上的文件必须能从官网产品页点击到达。`source_url` 可以不是官网域名，
    但 `source_page_url` 必须能证明它是官网发布的文件。
  - **反爬**：宏利官网需要 Playwright 有头浏览器（脚本会自动回退）；富卫主站会截断下载，
    以完整 CDN 地址的字节数为准。`verify-source-gate.mjs` 已封装这两种情况。
  - 存量向量（`legacy_unverified`）没有官网 URL，重抽时必须先过闸门，不能直接入库。
  - 批量实测：`node scripts/verify-pdf-sources.mjs [manifest.csv]`，默认读
    `logs/pdf-fetch-2026-12-04/MANIFEST.csv`，结果写 `logs/pdf-source-check/results.csv`。
  - 没有官网 PDF 的产品，宁可不做，不建 DB 行、不生成对比页。
- **PDF 不放 `public/`**：`public/pdfs-by-company/` 不存在，`public/pdfs/` 已被
  `.gitignore` 排除；线上 PDF 由 R2 提供，经 `/api/pdf-url` 签发预签名 URL。
- 两个合法 PDF 来源：
  1. **已核验 PDF 池**（优先）：
     `logs/pdf-fetch-2026-12-04/upload-ready/pdfs/<slug>.pdf`
     清单 `logs/pdf-fetch-2026-12-04/MANIFEST.csv` 有 `source_url` / `source_kind` / `sha256` 三列，先核对域名。
  2. **新 PDF**：放在 `logs/pdf-inbox/<company-slug>/<slug>.pdf`，并在清单里补来源 URL。
- 向量里的 PDF 字段固定为：
  - `base.local_pdf_path`: `/pdfs/<slug>.pdf`
  - `base.source_pdf_filename`: `<slug>.pdf`
  - R2 object key: `pdfs/<slug>.pdf`
  - `source_trace.source_url` / `source_kind` / `source_pdf_sha256`：必须填，用于回溯
- 公司 slug 用现有的：`aia-hk`、`prudential-hk`、`manulife-hk`、`fwd-hk`、`axa-hk`、
  `ping-an`、`taikang-life`、`cpic-life`、`new-china-life`。
- 新产品 slug：`<company-slug 去后缀>-<产品英文名 kebab-case>`，
  例如 `aia-hk` 的某新产品 → `aia-new-product`，与现有文件名风格一致。
- **新公司**：`add-product-from-vector.cjs` 不会自动建公司；先插入 companies 行，
  或先跑一次 `node scripts/sync-vectors-to-db.cjs --apply`（会自动建公司）。

### Step 1：抽取 PDF 文本

```bash
cd D:\workspace\policy-vector.com\repo
node scripts/dump-pdf-text.mjs logs/pdf-inbox/<company>/<slug>.pdf
```

输出到 `logs/pdf-text/<company>/<slug>.txt`，带 `=== [PAGE n] ===` 页码标记。

**双引擎取优**：默认同时跑 pdfjs-dist 和 MuPDF（npm `mupdf`，PyMuPDF 同内核），
取中文字符更多的输出。部分 PDF 的字体缺 ToUnicode 映射，pdfjs 会整句丢字，
只看“中文字符密度”不会触发回退，所以两个引擎都要跑。可用 `--engine=mupdf` /
`--engine=pdfjs` 强制指定。页码引用以输出 txt 的 `=== [PAGE n] ===` 为准。

如果输出出现 `[quality] ... 无法解码的字符`，说明文本层缺数字或个别字：
数字类字段必须用 `node scripts/render-pdf-page.mjs <pdf> <页码>` 渲染页面后人工核对，
并在对应 `field_evidence` 加 `note: "按页面图像核对"`（`product_features` 用
`evidence_note`）。

如果报 "too short"，说明是图片型 PDF：改用 Read 工具直接读 PDF（若可读），
或明确告知用户无法抽取，禁止凭空编造。

用 Read 工具读取输出的 txt（长文件分段读，全部读完，不要跳页）。

### Step 2：agent 产出 JSON

**读必读文档**（写 JSON 前）：
`references/product-vector-format.md`（目标格式 + 180 键词汇表 + 自检清单）和
`references/extraction-rules.md`（抽取规则 + 2026-12-04 对齐补充）。

#### 新增产品

产出两个文件：

1. `data/vectors/<company>/<slug>.vector.json` — 产品向量
2. `data/vectors/<company>/<slug>.meta.json` — 入库元数据（格式见
   `scripts/add-product-from-vector.cjs` 头注释：`product_name_zh`、
   `product_name_zh_tw`（可选）、`product_name_en`、`summary_zh`、`summary_zh_tw`（可选）、
   `summary_en`、tags、region、policy_currency、brochure_filename 等）

#### 重抽已有产品

- **只产出 `vector.json`，不需要 meta.json**。
- `base` 里的名称与运营字段（`product_name*`、`display_name`、`is_hot_discussed`、
  `market_attention`）**继承旧向量**；其余字段以 PDF 为准。
- 入库走 Step 4 的 `sync-vectors-to-db.cjs`，不要用 add-product（它会拒绝已存在 slug）。

#### vector.json 要点

- `product_vector_version` 固定 `"2.18"`（66 个向量全部如此；字段注册表终版为
  `data/compare-field-registry-v2.21.json`，字段集与 2.18 零增删）
- `base` 含扩展字段（product_id/slug/company_slug/company_name/category_zh/
  product_name_zh_cn/product_name_zh_hk/display_name/local_pdf_path/source_pdf_filename 等）
- `core.<category>_core` 按类别压缩填充，另一个 core 为 null
- `compare_profile` 必填——比较页数据源，优先使用 reference 的 180 键词汇表；
  PDF 披露的每项保障都必须落地，禁止只抽核心字段而丢专项保障数字。
  词汇表确实没有的全新保障类型可以新增 snake_case 键，但必须在
  `source_trace.field_evidence` 里有 `compare_profile.<键名>` 的证据，校验器会强制。
- `product_features[].evidence_quote` 和 `field_evidence[*].quote` 必须是 PDF 原文。
  `scripts/validate-vector.mjs` 会逐条核对；文本层缺数字的条目要渲染页面核对并标
  `note: "按页面图像核对"`（`product_features` 用 `evidence_note`）。
- `modules` 五件套齐全；`comparison_flags` 14 键齐全且与 compare_profile/core 联动一致
- `product_features`（数组，每条必须有 `evidence_quote`）、`feature_tags`（数组）、
  `display_features`（产品页特色卡片，**4-7 条**）
- `source_trace.field_evidence`：重要字段给 `{source, pages, quote, confidence}`；
  `confidence` 只能是 `high` / `medium`（不再使用 `medium_high` / `low`）
- `source_trace` 另需记录 `source_url`（官网 PDF 地址）、`source_page_url`（官网产品页，
  CDN 文件时必填）、`source_kind`、`source_pdf_sha256`；没有官网 URL 的 PDF 不允许进入本流程
- `extraction_meta.method` 注明 `"agent_skill_v2.18: agent 按官方手册逐页阅读并结构化抽取"`

**口径**（详见 references）：

- 缺失值：布尔 → `false`，文本 → `null`（不再用哨兵值）
- 展示值一律简体中文；繁体原文只进 evidence quote
- 数字字段（`*_start_year` / `*_percent` / `*_count` 等）必须是 number，
  且「数字字段 + summary」双落
- `guaranteed_irr` 只填手册明文保证值；非保证演示总 IRR 填 `highest_illustrated_irr`
- 运营字段 `market_attention` / `priority` / `_v2_12_removed_fields` /
  `ci_precision_extraction_status` **不要写进 compare_profile**；入库阶段继承/忽略
- 产品名：`product_name_zh_hk` 用 PDF 封面官方繁体名；`product_name_zh_cn` 只做
  繁→简转写，不做营销改写；不要凭印象翻译成另一个产品名
- 枚举：`product_category` 用 `critical_illness` / `savings`；人民币用 `"CNY"`

### Step 3：校验

```bash
npx -y node@22 scripts/validate-vector.mjs <company> <slug>
# 或
npm run vectors:validate:file -- <company> <slug>
```

有 ERROR 必须修复后重跑。已过闸的向量必须 **0 ERROR**；可以存在的警告只有两类：
数字类字段需要“按页面图像核对”的提示，以及数字容差提示。校验会强制检查：
来源闸门记录（SHA、官网 URL、身份核验）、新增键证据、引文是否能在 PDF 文本中找到、
禁止键、数字字段类型、summary 60 字上限、display_features 4-7 条、
field_evidence confidence、14 个 comparison_flags 等。

### Step 4：入库

#### 4a 本机（工作副本）

```bash
npx -y node@22 scripts/add-product-from-vector.cjs --company=<company> --slug=<slug> --dry-run
# 确认无误后：
npx -y node@22 scripts/add-product-from-vector.cjs --company=<company> --slug=<slug>
```

脚本会：写 products 表（`manual_verified` / `isPublished=true`）、写详情摘要行、
生成同类别已发布产品的 comparisons、更新 `lib/translations.ts` 三语、
更新 `data/product-registry.json`。

本机库只是工作副本：它和生产库已经不一致（本机有未部署的行、生产有本机缺的行），
本机写入还在 `dev.db-wal` 里。**不要用本机 `dev.db` 覆盖生产库。**

#### 4b 生产（权威库）

CI 部署包不含 `prisma/dev.db`，所以推送后产品页读向量会立刻上线，但列表和对比
仍要等生产库执行同一批脚本。顺序：

1. 等 CI 部署完成，确认服务器 HEAD 是新提交。
2. SSH 到服务器，在 `/opt/apps/HKinsuranceVS` 下执行：

```bash
bash scripts/ingest-products.sh <company>:<slug> [<company>:<slug> ...]
```

脚本会：自动使用 `.next/standalone/node_modules`、用 SQLite backup API 备份、
逐个先 `--dry-run` 再写入、最后输出 products/published/comparisons 计数和重复 slug。
生产库含 User/Account/Session/Discussion/Comment 等用户表，**只能增量入库，不能整体覆盖**。

3. 回滚：用 `/tmp` 或 `prisma/dev.db.bak-<时间戳>` 的备份恢复。脚本在
   `prisma/dev.db.bak-<STAMP>` 留一份。

#### 重抽已有产品

```bash
npx -y node@22 scripts/sync-vectors-to-db.cjs            # dry-run，默认不写
npx -y node@22 scripts/sync-vectors-to-db.cjs --apply    # 写入
```

脚本会按 `data/vectors` 更新/插入 companies 与 products，**保留原有
`isPublished` / `dataStatus`**；新插入的产品状态为 `manual_verified`。
它**不会**重建 comparisons、不会改 translations、不会改 product-registry。
重抽已有产品通常不需要这些（已有 rows/比较/翻译）。

### Step 5：PDF 上 R2

- 上传：`node scripts/r2-sync.mjs upload <company>/<slug> [--pdf=<路径>]`
  object key 固定 `pdfs/<slug>.pdf`（与 `lib/pdf-key.ts` 一致）。
- 上传前脚本会校验本地文件 `%PDF` 开头，且 sha256 = 向量的
  `source_trace.source_pdf_sha256`，不一致拒绝上传（避免把旧文件或错文件传上去）。
- 上传后完整回读，再算一次 SHA；用 `verify` 复核：
  `node scripts/r2-sync.mjs verify <company>/<slug>`
- 预签名实测：`node scripts/r2-sync.mjs presign <slug>`。**必须用 GET**；
  GET 的签名不覆盖 HEAD，用 HEAD 会得到 403 的假警报。
- 全量核对：`node scripts/r2-sync.mjs sweep`（66 个对象，约 168 MB）。
- 凭据从 `.env.local` 读取；`.env` 里是 placeholder，不能用于上传。
- 本地不要复制到 `public/`；`public/pdfs/` 已被 gitignore，生产不提供静态 PDF。

### Step 6：页面验证

dev server（`npm run dev -- -p 3400`，curl 需加 `--noproxy '*'`）：

```bash
curl -s --noproxy '*' -o /dev/null -w "%{http_code}" http://127.0.0.1:3400/zh-CN/products
curl -s --noproxy '*' -o /dev/null -w "%{http_code}" "http://127.0.0.1:3400/zh-CN/compare/<新slug>-vs-<已有slug>"
curl -s --noproxy '*' -o /dev/null -w "%{http_code}" "http://127.0.0.1:3400/zh-CN/product/<新slug>"
```

产品应出现在列表页，详情页与比较页 200。比较页要求两侧向量都存在，否则应 404。

生产验证（CI 部署 + 生产库入库完成后）：

```bash
curl -s --noproxy '*' -o /dev/null -w "%{http_code}" "https://policy-vector.com/zh-CN/product/<slug>"
curl -s --noproxy '*' -o /dev/null -w "%{http_code}" "https://policy-vector.com/zh-CN/compare/<slug>-vs-<已有slug>"
# sitemap 是否收录
curl -s --noproxy '*' https://policy-vector.com/sitemap.xml | grep -q "product/<slug>"
# R2 预签名 GET 是否 200 / application/pdf
node scripts/r2-sync.mjs presign <slug>
```

已过闸向量还要在生产验证：`node scripts/r2-sync.mjs verify <company>/<slug>`。

## 铁律

1. **只从 PDF 提取，且 PDF 必须来自保险公司官网**；布尔缺失填 false、文本缺失填 null，
   禁止推断编造。无官网出处的 PDF（本地归档/第三方/CDN 无跳转链）不得使用。
2. **字段覆盖完整**：PDF 披露的每项保障都要结构化落地（compare_profile 词汇表
   → product_features），写完 JSON 过一遍 reference 里的自检清单。
3. **IRR / 回本年**：PDF 明确给出才填，否则 null；只有"X 倍保费"演示时填
   `highest_illustrated_return_multiple`，不得换算成 IRR。
4. **保证 / 非保证**严格区分，非保证字段描述必须带"非保证"字样。
5. **compare_profile 展示值一律简体中文**；繁体原文只进 evidence quote。
6. evidence 的 quote 必须是 PDF 原文，禁止改写。
7. **新增与重抽分开**：新增用 add-product；重抽用 sync。不要绕过校验。
8. **PDF 只进 R2**，本地放 `logs/`，不提交 git，不放 `public/`。
9. **产品名以 PDF 封面为准**：繁体官方名 → zh_hk；只做繁简转换 → zh_cn。
10. **运营字段不在抽取阶段产出**：`market_attention` / `priority` /
    `is_hot_discussed` 由入库阶段继承，compare_profile 不写。
11. **未过闸门的向量不得入库**：新向量必须在 `data/source-gate.json` 的 `products` 里
    有记录，SHA 与 `source_trace.source_pdf_sha256` 一致，校验器会报 ERROR。
12. **R2 对象 SHA 必须等于向量记录的 SHA**：用 `scripts/r2-sync.mjs` 上传和复核，
    不接受只比文件大小。

## 环境

- **DB 脚本需要 Node 22**：本机 `node_modules/better-sqlite3` 是按 Node 22 编译的；
  当前 shell 若是 Node 24，`new Database()` 会报 `NODE_MODULE_VERSION 127 vs 137`。
  统一用 `npx -y node@22 scripts/...`（与部署一致）。
- R2 凭据在 `.env.local`；`.env` 里是 placeholder，不能用于上传。
- DB 路径：脚本自动找 `prisma/dev.db`；也可用 `DATABASE_PATH` 指定。
  本机库只是工作副本，生产库才是权威，见 Step 4。
- 不再依赖 OpenAI；`npm run vectors:extract` 是旧 GPT 管线，本 skill 不使用。

## 当前库存

库存快照（66 个向量、22 个已过闸、44 个存量未过闸、生产库 66 个已发布）
统一维护在 `HANDOFF.md` 的「2026-12-08 状态」一节，避免本文件随数字变化而过期。
抽取前先跑 `node scripts/validate-vector.mjs` 和 `node scripts/r2-sync.mjs sweep` 看真实现状。

## 已知数据问题（抽取/入库时留意）

- 11 个向量的中文名与官方名不一致（英文名与 PDF 本身是对的），例如
  `aia-essence-on-your-side` 写成"医疗保险"、`prudential-enlit-savings` 写成"隽享"、
  `prudential-prime-ace` 写成"隽耀"、`fwd-noble-fortune` 写成"尊贵财富"。
  重抽时以 PDF 封面名为准。
- `manulife-manucentury` 与 `manulife-genesis-centurion` 使用同一份 PDF
  （sha `661e5499…`），是重复向量；宏利官网现分为 22 页 Genesis 与 28 页
  Genesis Centurion，需人工确认映射。
- `cpic-evergreen-whole-life` 的 slug/旧名是"常青终身寿"，PDF 实际是
  「太保鑫相伴（至尊版）终身寿险」。
- `axa-wealth-advance-savings-ii-ultimate` 的旧 R2 文件是「盛利 II」手册，
  已于 2026-12-08 换成「安進 II」12 页手册并回读校验（SHA `d8f569c8…`）。
- 三家安盛手册（`axa-maxgoal-ii`、`axa-care-for-all-ci`、
  `axa-wealth-advance-savings-ii-ultimate`）的文本层丢数字/符号，相关数字字段的
  `field_evidence` 已标「按页面图像核对」；重抽时必须先渲染页面确认数字。
