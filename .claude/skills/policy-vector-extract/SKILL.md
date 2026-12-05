---
name: policy-vector-extract
description: Policy Vector 保险产品向量抽取技能。从官方产品手册 PDF 抽取 ProductVector 结构化数据并入库（不依赖 OpenAI，由 agent 按原管线规则直接产出 JSON）。当用户要求"抽取产品向量/新增保险产品/解析产品 PDF/重抽产品/扩大产品池"时使用。适用仓库 D:\workspace\policy-vector.com\repo（policy-vector.com / HKinsuranceVS）。
---

# Policy Vector 产品向量抽取

从官方保险产品手册 PDF 抽取 ProductVector 结构化数据并入库到 policy-vector.com 站点。
原管线用 GPT-4o 抽取，本技能改为 **agent 自己按同样的规则读 PDF 文本、产出 JSON**，
复用仓库原生的校验与入库脚本，保证与现有 45 个产品数据格式一致。

## 总流程（6 步）

```
确认 PDF 来源 → 抽文本 → agent 产出 vector (+meta) → 校验 → 入库(新增/重抽分支) → 页面/R2 验证
```

### Step 0：确认输入（先过来源闸门）

- 仓库根目录：`D:\workspace\policy-vector.com\repo`
- **铁门：只做有官网 PDF 出处的产品。** 先看 PDF 的 `source_url` 域名是否属于该公司官网：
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
    覆盖的计划级别/附加险），结果写入 `logs/.tmp-gate/identity-check.json`；
    `logs/.tmp-newpdf/postcheck.py` 会强制校验「向量 SHA = 闸门记录 SHA」且
    「产品名出现在 PDF 文本中」。名称对不上、或只是同系列其他产品的册子，一律不通过。
  - 批量实测：`node scripts/verify-pdf-sources.mjs [manifest.csv]`，结果写
    `logs/pdf-source-check/results.csv`。
  - 没有官网 PDF 的产品，宁可不做，不建 DB 行、不生成对比页。
- **PDF 不放 `public/`**：`public/pdfs-by-company/` 不存在，`public/pdfs/` 已被
  `.gitignore` 排除；线上 PDF 由 R2 提供，经 `/api/pdf-url` 签发预签名 URL。
- 两个合法 PDF 来源：
  1. **已核验 PDF 池**（优先）：
     `logs/pdf-fetch-2026-12-04/upload-ready/pdfs/<slug>.pdf`
     清单 `MANIFEST.csv` 有 `source_url` / `source_kind` / `sha256` 三列，先核对域名。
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

**双引擎自动回退**：默认 pdfjs-dist；若 PDF 的 CJK 字体缺 ToUnicode 映射导致中文
抽取质量不足，脚本自动回退 MuPDF（npm `mupdf`，PyMuPDF 同内核）。可用
`--engine=mupdf` / `--engine=pdfjs` 强制指定。页码引用以输出 txt 的
`=== [PAGE n] ===` 为准。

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
   `scripts/add-product-from-vector.cjs` 头注释：product_name_zh / zh_tw / en、
   summary_zh / en、tags、region、policy_currency、brochure_filename 等）

#### 重抽已有产品

- **只产出 `vector.json`，不需要 meta.json**。
- `base` 里的名称与运营字段（`product_name*`、`display_name`、`is_hot_discussed`、
  `market_attention`）**继承旧向量**；其余字段以 PDF 为准。
- 入库走 Step 4 的 `sync-vectors-to-db.cjs`，不要用 add-product（它会拒绝已存在 slug）。

#### vector.json 要点

- `product_vector_version` 固定 `"2.18"`（线上 45 个向量全部如此；字段注册表终版为
  `data/compare-field-registry-v2.21.json`，字段集与 2.18 零增删）
- `base` 含扩展字段（product_id/slug/company_slug/company_name/category_zh/
  product_name_zh_cn/product_name_zh_hk/display_name/local_pdf_path/source_pdf_filename 等）
- `core.<category>_core` 按类别压缩填充，另一个 core 为 null
- `compare_profile` 必填——比较页数据源，键名只能取 reference 的 180 键词汇表；
  PDF 披露的每项保障都必须落地，禁止只抽核心字段而丢专项保障数字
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
node scripts/validate-vector.mjs <company> <slug>
# 或
npm run vectors:validate:file -- <company> <slug>
```

有 ERROR 必须修复后重跑，直到只剩警告或全过。校验会额外检查：禁止键、数字字段类型、
summary 60 字上限、display_features 4-7 条、field_evidence confidence、14 个
comparison_flags 等。

### Step 4：入库

#### 新增产品

```bash
node scripts/add-product-from-vector.cjs --company=<company> --slug=<slug> --dry-run
# 确认无误后：
node scripts/add-product-from-vector.cjs --company=<company> --slug=<slug>
```

脚本会：写 products 表（`manual_verified` / `isPublished=true`）、写详情摘要行、
生成同类别已发布产品的 comparisons、更新 `lib/translations.ts` 三语、
更新 `data/product-registry.json`。

#### 重抽已有产品

```bash
node scripts/sync-vectors-to-db.cjs            # dry-run，默认不写
node scripts/sync-vectors-to-db.cjs --apply    # 写入
```

脚本会按 `data/vectors` 更新/插入 companies 与 products，**保留原有
`isPublished` / `dataStatus`**；新插入的产品状态为 `manual_verified`。
它**不会**重建 comparisons、不会改 translations、不会改 product-registry。
重抽已有产品通常不需要这些（已有 rows/比较/翻译）。

### Step 5：PDF 上 R2

- 把 PDF 上传到 R2，key 固定 `pdfs/<slug>.pdf`（与 `lib/pdf-key.ts` 一致）。
- 本地不要复制到 `public/`；`public/pdfs/` 已被 gitignore，且生产不提供静态 PDF。
- 确认 `.env` 的 R2 变量名是 **`R2_BUCKET_NAME`**（代码读这个名字；
  旧的 `R2_BUCKET` 不会被读取，默认值同为 `policy-vector-pdfs`）。
- `base.local_pdf_path` 写 `/pdfs/<slug>.pdf`，`/api/pdf-url` 会转换成 R2 key。

### Step 6：页面验证

dev server（`npm run dev -- -p 3400`，curl 需加 `--noproxy '*'`）：

```bash
curl -s --noproxy '*' -o /dev/null -w "%{http_code}" http://127.0.0.1:3400/zh-CN/products
curl -s --noproxy '*' -o /dev/null -w "%{http_code}" "http://127.0.0.1:3400/zh-CN/compare/<新slug>-vs-<已有slug>"
curl -s --noproxy '*' -o /dev/null -w "%{http_code}" "http://127.0.0.1:3400/zh-CN/product/<新slug>"
```

产品应出现在列表页，详情页与比较页 200。比较页要求两侧向量都存在，否则应 404。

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

## 环境

- **DB 脚本需要 Node 22**：本机 `node_modules/better-sqlite3` 是按 Node 22 编译的；
  当前 shell 若是 Node 24，会报 `NODE_MODULE_VERSION 127 vs 137`。
  解决：切 Node 22（与部署一致），或 `npm rebuild better-sqlite3`。
- DB 路径：脚本自动找 `prisma/dev.db`；也可用 `DATABASE_PATH` 指定。
- 不再依赖 OpenAI；`npm run vectors:extract` 是旧 GPT 管线，本 skill 不使用。

## 当前 PDF 库存与来源（2026-12-05 实测）

- 45 行清单去重后 **43 个产品**：42 个有 PDF，1 个真缺（`taikang-zengduoduo`）。
- **实测通过（官网链接 200 + PDF + sha 一致）：37 个产品**，可直接抽取。
- 不通过/待处理：
  - `axa-wealth-advance-savings-ii-ultimate`：原 PDF 是「盛利 II」，已换为官网
    「安進 II」12 页 PDF 并重抽；DB 同步与 R2 上传待完成。
  - `fwd-crisis-u-supporter`：官网链接可下载，但返回的文件与本地 sha 不同 → 需用现行文件复核后重抽。
  - `fwd-noble-fortune`、`manulife-prestige-achiever`、`cpic-evergreen-whole-life`：本地归档，无 URL。
  - `pingan-fuli-20-ci`：PDF 来自深蓝保，不得新增。
  - `pingan-ruyi-quanneng-ci`：missing 行是重复登记，官方版 `pingan-ruyi-quanneng-2025-ci` 已有。
- 线上 36 个已发布产品中：**32 个来源通过，4 个待处理**（FWD 2、宏利 1、新华 1）。
- 20 个 PDF 是官网新版（sha 与旧向量不同），重抽时以这些新版为准；
  其中 `aia-essence-on-your-side` 页数 24（旧向量 13）、
  `taikang-xinxingshijia-2026-zunxiangban-b` 是 12 页条款（旧向量为 7 页说明书）。
- 另有 6 个新品 PDF 在 `logs/pdf-archive2/new-products/`，**来源 URL 未记录，
  按未验证处理**；抽取前必须先补官网链接并实测下载。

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
