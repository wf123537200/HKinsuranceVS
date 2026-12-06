import type { Locale } from "../i18n/config";

export type LegalSlug = "privacy" | "terms" | "about" | "contact" | "disclaimer";

export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "h"; text: string };

export interface LegalSection {
  title: string;
  blocks: LegalBlock[];
}

export interface LegalDoc {
  title: string;
  description: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
  email?: string;
}

const p = (text: string): LegalBlock => ({ type: "p", text });
const ul = (...items: string[]): LegalBlock => ({ type: "ul", items });
const h = (text: string): LegalBlock => ({ type: "h", text });

const EMAIL = "contact@policy-vector.com";

const en: Record<LegalSlug, LegalDoc> = {
  privacy: {
    title: "Privacy Policy",
    description:
      "How Policy Vector collects, uses and protects personal data.",
    updated: "6 December 2026",
    intro:
      "Policy Vector (“Policy Vector”, “we”, “us”) is an independent insurance product research website. This policy explains what personal data we collect, why we collect it, and the choices you have. It applies to policy-vector.com and its language versions.",
    sections: [
      {
        title: "1. Information we collect",
        blocks: [
          p("We collect only the information needed to operate and improve the service."),
          ul(
            "Account data: email address, username and authentication data when you register or sign in. Authentication is handled by Supabase.",
            "Content you submit: discussions, comments, correction requests and emails you send us.",
            "Usage data: pages viewed, searches, products compared, approximate location derived from your IP address, browser and device type, and referring pages. This is collected through Google Analytics 4.",
            "Preference data: language choice and cookie consent choice.",
            "Technical data: server logs, security events and comparison quota records."
          ),
        ],
      },
      {
        title: "2. How we use information",
        blocks: [
          ul(
            "Provide, secure and maintain the website and your account.",
            "Display discussions and comments you choose to post.",
            "Apply comparison limits and prevent abuse.",
            "Respond to questions, corrections and privacy requests.",
            "Understand aggregate usage and improve product pages and comparisons.",
            "Comply with legal obligations and enforce our terms."
          ),
        ],
      },
      {
        title: "3. Cookies and analytics",
        blocks: [
          p("We use a small number of cookies and browser storage entries."),
          ul(
            "NEXT_LOCALE — remembers your language choice. Stored for up to 1 year.",
            "pv_consent — remembers whether you accepted or rejected analytics cookies. Stored for up to 1 year.",
            "_ga and _ga_<id> — Google Analytics 4 cookies used to measure visits and interactions. They are set only with analytics consent and may last up to 24 months. If you reject analytics, Google Analytics runs in consent mode with analytics storage denied and does not set these cookies.",
            "Supabase authentication tokens are stored in browser storage so you stay signed in."
          ),
          p(
            "We do not currently use advertising cookies. If we introduce advertising, we will update this policy and, where required, ask for consent through a Google-certified consent platform."
          ),
        ],
      },
      {
        title: "4. Legal bases",
        blocks: [
          p(
            "Where data protection law requires a legal basis, we rely on: performance of a contract (providing your account and requested features); legitimate interests (security, service improvement and understanding aggregate usage); consent (analytics cookies and optional communications); and legal obligation."
          ),
        ],
      },
      {
        title: "5. Sharing",
        blocks: [
          ul(
            "Google Analytics 4 — usage analytics.",
            "Supabase — authentication and database services.",
            "Cloudflare R2 — PDF storage and signed delivery.",
            "Hosting and infrastructure providers that operate the site.",
            "Professional advisers or authorities when required by law."
          ),
          p("We do not sell personal data."),
        ],
      },
      {
        title: "6. International transfers",
        blocks: [
          p(
            "Our providers may process data in countries other than yours. Where required, we rely on appropriate safeguards such as standard contractual clauses."
          ),
        ],
      },
      {
        title: "7. Retention",
        blocks: [
          p(
            "Account data is kept while your account exists. Discussions and comments remain until deleted or removed. Analytics data is kept for the retention period configured in Google Analytics (currently up to 14 months). Server logs are kept for a short period for security and troubleshooting."
          ),
        ],
      },
      {
        title: "8. Your rights",
        blocks: [
          p(
            "Depending on your location, you may have the right to access, correct, delete, restrict or object to processing, receive a portable copy, or withdraw consent. Contact us to exercise these rights. You may also complain to your local data protection authority."
          ),
        ],
      },
      {
        title: "9. Security",
        blocks: [
          p(
            "We use access controls, encrypted connections and reputable service providers. No method of transmission or storage is completely secure."
          ),
        ],
      },
      {
        title: "10. Children",
        blocks: [
          p(
            "The service is intended for adults and is not directed to children under 18. If you believe a child has provided personal data, contact us and we will delete it."
          ),
        ],
      },
      {
        title: "11. Changes",
        blocks: [
          p(
            "We may update this policy. The date at the top shows the latest version. Material changes will be highlighted on the site."
          ),
        ],
      },
      {
        title: "12. Contact",
        blocks: [
          p("Questions or requests: contact@policy-vector.com."),
        ],
      },
    ],
    email: EMAIL,
  },

  terms: {
    title: "Terms of Service",
    description:
      "The rules for using Policy Vector and the limits of the information we provide.",
    updated: "6 December 2026",
    intro:
      "These terms govern your use of policy-vector.com and its language versions. By using the site, you agree to them. If you do not agree, please do not use the site.",
    sections: [
      {
        title: "1. The service",
        blocks: [
          p(
            "Policy Vector is an independent research website that organises information from official insurer product brochures and presents it for comparison. We do not sell insurance products and do not provide personalised insurance, financial, investment or legal advice."
          ),
        ],
      },
      {
        title: "2. Use of the service",
        blocks: [
          ul(
            "Use the site only for lawful purposes.",
            "Do not attempt to gain unauthorised access to accounts, systems or data.",
            "Do not use automated means in a way that overloads or disrupts the service; ordinary search-engine and AI crawler access consistent with our robots.txt is permitted.",
            "Do not upload malware, impersonate another person, or interfere with other users.",
            "Comply with the laws that apply to you."
          ),
        ],
      },
      {
        title: "3. Accounts",
        blocks: [
          p(
            "You must provide accurate information and keep your credentials secure. You are responsible for activity under your account. We may suspend or terminate accounts that violate these terms or create risk for the service or other users."
          ),
        ],
      },
      {
        title: "4. User content",
        blocks: [
          p(
            "You retain ownership of discussions, comments and other content you submit. You grant us a non-exclusive licence to host, display, format and moderate that content so we can operate the site. Content must not be unlawful, misleading, infringing or harmful. We may remove content and restrict accounts where necessary."
          ),
        ],
      },
      {
        title: "5. Intellectual property",
        blocks: [
          p(
            "The site design, original text and data compilation are owned by Policy Vector or its licensors. Insurer names, logos and trademarks belong to their respective owners. Product brochures and policy documents belong to the insurers and are provided for reference. Do not reproduce site content at scale without permission, except as allowed by law."
          ),
        ],
      },
      {
        title: "6. Third-party content and links",
        blocks: [
          p(
            "We link to official insurer pages, brochures and other third-party resources. We do not control those resources and are not responsible for their content, availability or accuracy. Always verify details with the insurer and the official policy documents."
          ),
        ],
      },
      {
        title: "7. Disclaimers",
        blocks: [
          p(
            "The service is provided on an “as is” and “as available” basis. We do not warrant that the information is complete, current or error-free, or that the site will be uninterrupted. Official policy documents, illustrations and the insurer’s underwriting decision prevail over the information on this site. Non-guaranteed benefits are not guaranteed."
          ),
        ],
      },
      {
        title: "8. Limitation of liability",
        blocks: [
          p(
            "To the maximum extent permitted by law, we are not liable for indirect, incidental or consequential loss, or for decisions made in reliance on the information on this site. Nothing in these terms excludes liability that cannot lawfully be excluded."
          ),
        ],
      },
      {
        title: "9. Changes and termination",
        blocks: [
          p(
            "We may change, suspend or discontinue all or part of the site. We may update these terms; the date at the top shows the latest version. Continued use after a change means you accept the updated terms."
          ),
        ],
      },
      {
        title: "10. Governing law and contact",
        blocks: [
          p(
            "These terms are governed by the laws applicable at the operator’s principal place of business, without regard to conflict-of-law rules. Nothing in these terms limits mandatory rights you have under the consumer laws of your place of residence. Questions: contact@policy-vector.com."
          ),
        ],
      },
    ],
    email: EMAIL,
  },

  about: {
    title: "About Policy Vector",
    description:
      "How Policy Vector builds a source-linked insurance product database for Hong Kong and mainland China.",
    updated: "6 December 2026",
    intro:
      "Policy Vector is an independent research project that turns official insurance product brochures into structured, comparable information.",
    sections: [
      {
        title: "What we do",
        blocks: [
          p(
            "We collect official product brochures published by insurers in Hong Kong and mainland China, extract the disclosed product terms into a common structure, and publish product pages and side-by-side comparisons in English, Simplified Chinese and Traditional Chinese."
          ),
        ],
      },
      {
        title: "How product data is built",
        blocks: [
          ul(
            "Every product must have an official insurer brochure PDF. Products without a verifiable official source are not added.",
            "We record the source page, the PDF URL and its SHA-256 fingerprint, and keep page references for key fields.",
            "Disclosed benefits, currencies, premium terms, guaranteed and non-guaranteed values, break-even years and illustrated returns are normalised into a shared vector.",
            "Automated validation checks field types, required sections and evidence links against the source text.",
            "Products that are discontinued, duplicated or cannot be source-verified are marked noindex and excluded from the sitemap."
          ),
        ],
      },
      {
        title: "What we cover",
        blocks: [
          p(
            "The catalogue currently focuses on critical illness and savings products from major Hong Kong and mainland Chinese insurers. Each product page shows its region, currency, product type and official source. Comparison pages are generated only when both products have enough verified fields."
          ),
        ],
      },
      {
        title: "What we do not do",
        blocks: [
          p(
            "We do not sell insurance, arrange policies, provide personalised advice or replace the insurer’s official documents. We do not substitute third-party summaries or unverified data for an official brochure."
          ),
        ],
      },
      {
        title: "Corrections",
        blocks: [
          p(
            "If a product name, figure or source link is wrong, email contact@policy-vector.com with the page URL and the official document that shows the correct information. Corrections are reviewed against the primary source before publication."
          ),
        ],
      },
      {
        title: "Contact",
        blocks: [p("General enquiries: contact@policy-vector.com.")],
      },
    ],
    email: EMAIL,
  },

  contact: {
    title: "Contact Policy Vector",
    description:
      "How to reach Policy Vector for corrections, privacy requests, partnerships or media.",
    updated: "6 December 2026",
    intro:
      "The fastest way to reach us is email. We read every message, although we cannot provide personal insurance advice.",
    sections: [
      {
        title: "Corrections and removal requests",
        blocks: [
          p(
            "If a product page is inaccurate, outdated or should not be listed, email contact@policy-vector.com with the page URL, the product name and the official document or insurer page that supports your request."
          ),
        ],
      },
      {
        title: "Privacy requests",
        blocks: [
          p(
            "To access, correct or delete personal data, or to withdraw consent, email contact@policy-vector.com from the address associated with your account. We may ask for information to verify the request."
          ),
        ],
      },
      {
        title: "Partnerships and media",
        blocks: [
          p(
            "For research collaborations, data questions or media enquiries, email contact@policy-vector.com with a short description of your request and deadline."
          ),
        ],
      },
      {
        title: "Response times",
        blocks: [
          p(
            "We aim to respond within five business days. We cannot provide urgent advice on a policy, claim or purchase decision; please contact the insurer or a licensed professional."
          ),
        ],
      },
    ],
    email: EMAIL,
  },

  disclaimer: {
    title: "Disclaimer",
    description:
      "Important limits on the information published by Policy Vector.",
    updated: "6 December 2026",
    intro:
      "Please read this disclaimer before relying on any information on Policy Vector.",
    sections: [
      {
        title: "1. General information only",
        blocks: [
          p(
            "Policy Vector publishes research and educational information about insurance products. It is not a recommendation to buy, surrender or replace any policy."
          ),
        ],
      },
      {
        title: "2. Not financial or insurance advice",
        blocks: [
          p(
            "We are not acting as your insurer, broker, agent or adviser. We do not assess your needs, affordability, tax position or risk tolerance. Speak to a licensed insurance professional before making a decision."
          ),
        ],
      },
      {
        title: "3. Official documents prevail",
        blocks: [
          p(
            "Product summaries and comparisons are derived from official brochures but may omit conditions, exclusions, waiting periods, underwriting rules or fees. The policy contract, benefit illustration and insurer’s official documents always prevail."
          ),
        ],
      },
      {
        title: "4. Accuracy and completeness",
        blocks: [
          p(
            "We work to keep the data accurate and current, but products and insurer websites change. We do not guarantee that every field is complete, up to date or error-free. Always verify a figure against the official source linked on the page."
          ),
        ],
      },
      {
        title: "5. Non-guaranteed benefits",
        blocks: [
          p(
            "Illustrated returns, dividends, bonuses and other non-guaranteed benefits are not guaranteed. Actual outcomes depend on the insurer’s performance, charges and future conditions."
          ),
        ],
      },
      {
        title: "6. External links and PDFs",
        blocks: [
          p(
            "Links to insurer pages and PDF files are provided for reference. We do not control, endorse or take responsibility for third-party content. PDF access may require an account and is subject to the insurer’s own terms."
          ),
        ],
      },
      {
        title: "7. Advertising and compensation",
        blocks: [
          p(
            "We do not currently display third-party advertising or receive commission for products listed on the site. If we introduce advertising or affiliate links, we will disclose the relationship clearly and keep editorial content separate from commercial arrangements."
          ),
        ],
      },
      {
        title: "8. Limitation of liability",
        blocks: [
          p(
            "To the maximum extent permitted by law, Policy Vector is not liable for loss arising from reliance on the information on this site. Nothing in this disclaimer excludes liability that cannot lawfully be excluded."
          ),
        ],
      },
      {
        title: "9. Contact",
        blocks: [p("Questions about this disclaimer: contact@policy-vector.com.")],
      },
    ],
    email: EMAIL,
  },
};

const zhCN: Record<LegalSlug, LegalDoc> = {
  privacy: {
    title: "隐私政策",
    description: "Policy Vector 如何收集、使用和保护个人数据。",
    updated: "2026 年 12 月 6 日",
    intro:
      "Policy Vector（下称“Policy Vector”或“我们”）是一个独立的保险产品研究网站。本政策说明我们收集哪些个人数据、为何收集，以及您可以作出的选择。本政策适用于 policy-vector.com 及其各语言版本。",
    sections: [
      {
        title: "1. 我们收集的信息",
        blocks: [
          p("我们只收集运营和改进服务所需的信息。"),
          ul(
            "账户数据：注册或登录时的电子邮箱、用户名和认证数据。认证服务由 Supabase 提供。",
            "您提交的内容：讨论、评论、更正请求以及您发送给我们的邮件。",
            "使用数据：浏览页面、搜索、对比的产品、根据 IP 地址推算的粗略位置、浏览器和设备类型、来源页面。这些数据通过 Google Analytics 4 收集。",
            "偏好数据：语言选择和 Cookie 同意选择。",
            "技术数据：服务器日志、安全事件和对比额度记录。"
          ),
        ],
      },
      {
        title: "2. 我们如何使用信息",
        blocks: [
          ul(
            "提供、保护和维护网站及您的账户。",
            "展示您选择发布的讨论和评论。",
            "执行对比次数限制并防止滥用。",
            "回复问题、更正请求和隐私请求。",
            "了解整体使用情况，改进产品页和对比页。",
            "履行法律义务并执行我们的条款。"
          ),
        ],
      },
      {
        title: "3. Cookie 与统计",
        blocks: [
          p("我们使用少量 Cookie 和浏览器存储。"),
          ul(
            "NEXT_LOCALE — 记住您的语言选择，最长保存 1 年。",
            "pv_consent — 记住您接受还是拒绝统计 Cookie，最长保存 1 年。",
            "_ga 和 _ga_<id> — Google Analytics 4 用于统计访问和互动的 Cookie。仅在您同意统计后设置，最长保存 24 个月。如果您拒绝统计，Google Analytics 会以“拒绝分析存储”的同意模式运行，不设置这些 Cookie。",
            "Supabase 认证令牌保存在浏览器存储中，用于保持登录状态。"
          ),
          p(
            "我们目前不使用广告 Cookie。如果将来引入广告，我们会更新本政策，并在需要时通过 Google 认证的同意管理平台征求同意。"
          ),
        ],
      },
      {
        title: "4. 法律依据",
        blocks: [
          p(
            "在法律要求提供法律依据的情况下，我们依据：履行合同（提供账户和您请求的功能）；合法利益（安全、服务改进和了解整体使用情况）；同意（统计 Cookie 和可选通讯）；以及法律义务。"
          ),
        ],
      },
      {
        title: "5. 共享",
        blocks: [
          ul(
            "Google Analytics 4 — 使用统计。",
            "Supabase — 认证和数据库服务。",
            "Cloudflare R2 — PDF 存储和签名交付。",
            "运营网站的托管和基础设施服务商。",
            "法律要求时的专业顾问或主管机关。"
          ),
          p("我们不出售个人数据。"),
        ],
      },
      {
        title: "6. 跨境传输",
        blocks: [
          p(
            "我们的服务商可能在您所在国家或地区以外处理数据。在需要时，我们会采用标准合同条款等适当保障措施。"
          ),
        ],
      },
      {
        title: "7. 保存期限",
        blocks: [
          p(
            "账户数据在账户存续期间保存。讨论和评论在删除或移除前保存。统计数据按 Google Analytics 配置的保留期保存（目前最长 14 个月）。服务器日志仅为安全和故障排查短期保存。"
          ),
        ],
      },
      {
        title: "8. 您的权利",
        blocks: [
          p(
            "根据您所在地的法律，您可能有权访问、更正、删除、限制或反对处理、获取可携带副本，或撤回同意。请联系我们行使这些权利。您也可以向当地数据保护主管机关投诉。"
          ),
        ],
      },
      {
        title: "9. 安全",
        blocks: [
          p(
            "我们使用访问控制、加密连接和信誉良好的服务商。但任何传输或存储方式都无法保证绝对安全。"
          ),
        ],
      },
      {
        title: "10. 儿童",
        blocks: [
          p(
            "本服务面向成年人，不面向 18 岁以下儿童。如果您认为儿童向我们提供了个人数据，请联系我们删除。"
          ),
        ],
      },
      {
        title: "11. 政策更新",
        blocks: [
          p(
            "我们可能更新本政策。页面顶部的日期为最新版本日期。重大变更会在网站上提示。"
          ),
        ],
      },
      {
        title: "12. 联系我们",
        blocks: [p("问题或请求：contact@policy-vector.com。")],
      },
    ],
    email: EMAIL,
  },

  terms: {
    title: "服务条款",
    description: "使用 Policy Vector 的规则以及我们所提供信息的限制。",
    updated: "2026 年 12 月 6 日",
    intro:
      "本条款适用于您对 policy-vector.com 及其各语言版本的使用。使用本网站即表示您同意本条款；如不同意，请勿使用。",
    sections: [
      {
        title: "1. 服务内容",
        blocks: [
          p(
            "Policy Vector 是一个独立研究网站，将保险公司官方产品手册中的信息整理为结构化数据并用于对比。我们不销售保险产品，也不提供个性化的保险、财务、投资或法律建议。"
          ),
        ],
      },
      {
        title: "2. 使用规则",
        blocks: [
          ul(
            "仅将本网站用于合法目的。",
            "不得试图未经授权访问账户、系统或数据。",
            "不得以过载或干扰服务的方式使用自动化手段；符合我们 robots.txt 的常规搜索引擎和 AI 爬虫访问除外。",
            "不得上传恶意软件、冒充他人或干扰其他用户。",
            "遵守适用于您的法律。"
          ),
        ],
      },
      {
        title: "3. 账户",
        blocks: [
          p(
            "您必须提供准确信息并妥善保管登录凭据。您对账户下的活动负责。对于违反本条款或给服务、其他用户带来风险的账户，我们可能暂停或终止。"
          ),
        ],
      },
      {
        title: "4. 用户内容",
        blocks: [
          p(
            "您保留对讨论、评论及其他提交内容的所有权。您授予我们非独占许可，以便托管、展示、排版和审核这些内容。内容不得违法、误导、侵权或有害。我们可在必要时删除内容并限制账户。"
          ),
        ],
      },
      {
        title: "5. 知识产权",
        blocks: [
          p(
            "网站设计、原创文字和数据编排归 Policy Vector 或其许可方所有。保险公司名称、标识和商标归各自权利人所有。产品手册和保单文件归保险公司所有，仅供参考。除法律允许外，不得大规模复制本站内容。"
          ),
        ],
      },
      {
        title: "6. 第三方内容和链接",
        blocks: [
          p(
            "我们链接到保险公司官网、产品手册和其他第三方资源。我们无法控制这些资源，也不对其内容、可用性或准确性负责。购买前请始终向保险公司和官方保单文件核实。"
          ),
        ],
      },
      {
        title: "7. 免责声明",
        blocks: [
          p(
            "本服务按“现状”和“可用”状态提供。我们不保证信息完整、最新或无错误，也不保证网站不中断。官方保单文件、利益演示和保险公司的核保决定优先于本站信息。非保证利益不受保证。"
          ),
        ],
      },
      {
        title: "8. 责任限制",
        blocks: [
          p(
            "在法律允许的最大范围内，我们不对间接、附带或后果性损失负责，也不对依赖本站信息作出的决定负责。本条款不排除依法不能排除的责任。"
          ),
        ],
      },
      {
        title: "9. 变更与终止",
        blocks: [
          p(
            "我们可能变更、暂停或停止全部或部分网站，也可能更新本条款；顶部日期为最新版本。变更后继续使用即表示接受更新后的条款。"
          ),
        ],
      },
      {
        title: "10. 适用法律与联系",
        blocks: [
          p(
            "本条款适用运营方主要营业地所适用的法律，不考虑冲突法规则。本条款不限制您根据居住地消费者法律享有的强制性权利。问题请联系：contact@policy-vector.com。"
          ),
        ],
      },
    ],
    email: EMAIL,
  },

  about: {
    title: "关于 Policy Vector",
    description:
      "Policy Vector 如何构建面向香港与中国内地、可回溯来源的保险产品数据库。",
    updated: "2026 年 12 月 6 日",
    intro:
      "Policy Vector 是一个独立研究项目，把保险公司官方产品手册整理为结构化、可对比的信息。",
    sections: [
      {
        title: "我们做什么",
        blocks: [
          p(
            "我们收集香港和中国内地保险公司发布的官方产品手册，把披露的产品条款抽取为统一结构，并以英文、简体中文和繁体中文发布产品页和并排对比。"
          ),
        ],
      },
      {
        title: "产品数据如何构建",
        blocks: [
          ul(
            "每个产品都必须有保险公司官方产品手册 PDF；无法核实官方来源的产品不会收录。",
            "我们记录来源页面、PDF 地址和 SHA-256 指纹，并为关键字段保留页码引用。",
            "披露的保障、币种、缴费期、保证与非保证价值、回本年及演示回报会被归一化为统一向量。",
            "自动校验会检查字段类型、必需模块和证据链接是否与原文对应。",
            "停售、重复或无法核实来源的产品会标记为 noindex，并从 sitemap 中排除。"
          ),
        ],
      },
      {
        title: "覆盖范围",
        blocks: [
          p(
            "目前产品库以香港和中国内地主要保险公司的重疾险和储蓄险为主。每个产品页显示地区、币种、产品类型和官方来源。只有双方都有足够已核实字段时，才会生成对比页。"
          ),
        ],
      },
      {
        title: "我们不做什么",
        blocks: [
          p(
            "我们不销售保险、不安排投保、不提供个性化建议，也不替代保险公司的官方文件。我们不会用第三方摘要或未经核实的数据替代官方手册。"
          ),
        ],
      },
      {
        title: "更正",
        blocks: [
          p(
            "如果产品名称、数字或来源链接有误，请发送页面 URL 和显示正确信息的官方文件至 contact@policy-vector.com。更正会在发布前对照原始来源复核。"
          ),
        ],
      },
      {
        title: "联系",
        blocks: [p("一般咨询：contact@policy-vector.com。")],
      },
    ],
    email: EMAIL,
  },

  contact: {
    title: "联系 Policy Vector",
    description:
      "如何就更正、隐私请求、合作或媒体事宜联系 Policy Vector。",
    updated: "2026 年 12 月 6 日",
    intro:
      "最快的联系方式是电子邮件。我们会阅读每一条信息，但无法提供个人保险建议。",
    sections: [
      {
        title: "更正与移除请求",
        blocks: [
          p(
            "如果产品页不准确、已过时或不应收录，请发送页面 URL、产品名称和支持您请求的官方文件或保险公司页面至 contact@policy-vector.com。"
          ),
        ],
      },
      {
        title: "隐私请求",
        blocks: [
          p(
            "如需访问、更正或删除个人数据，或撤回同意，请使用与账户关联的邮箱发送至 contact@policy-vector.com。我们可能要求提供信息以核实请求。"
          ),
        ],
      },
      {
        title: "合作与媒体",
        blocks: [
          p(
            "如需研究合作、数据问题或媒体咨询，请发送至 contact@policy-vector.com，并简要说明需求和截止时间。"
          ),
        ],
      },
      {
        title: "回复时间",
        blocks: [
          p(
            "我们力争在五个工作日内回复。我们无法就保单、理赔或购买决定提供紧急建议；请联系保险公司或持牌专业人士。"
          ),
        ],
      },
    ],
    email: EMAIL,
  },

  disclaimer: {
    title: "免责声明",
    description: "使用 Policy Vector 信息时的重要限制。",
    updated: "2026 年 12 月 6 日",
    intro: "在依赖 Policy Vector 的任何信息前，请阅读本免责声明。",
    sections: [
      {
        title: "1. 仅供一般信息",
        blocks: [
          p(
            "Policy Vector 发布有关保险产品的研究和教育信息，不构成购买、退保或更换任何保单的建议。"
          ),
        ],
      },
      {
        title: "2. 不构成财务或保险建议",
        blocks: [
          p(
            "我们不是您的保险公司、经纪、代理或顾问，也不评估您的需求、负担能力、税务状况或风险承受能力。作出决定前请咨询持牌保险专业人士。"
          ),
        ],
      },
      {
        title: "3. 以官方文件为准",
        blocks: [
          p(
            "产品摘要和对比来自官方手册，但可能省略条件、除外责任、等待期、核保规则或费用。保单合同、利益演示和保险公司官方文件始终优先。"
          ),
        ],
      },
      {
        title: "4. 准确性与完整性",
        blocks: [
          p(
            "我们努力保持数据准确和最新，但产品和保险公司网站会变化。我们不保证每个字段都完整、最新或无错误。请始终对照页面链接的官方来源核实数字。"
          ),
        ],
      },
      {
        title: "5. 非保证利益",
        blocks: [
          p(
            "演示回报、红利、奖金及其他非保证利益均不受保证。实际结果取决于保险公司表现、费用和未来情况。"
          ),
        ],
      },
      {
        title: "6. 外部链接与 PDF",
        blocks: [
          p(
            "保险公司页面和 PDF 链接仅供参考。我们不控制、不背书也不对第三方内容负责。PDF 访问可能需要账户，并受保险公司自身条款约束。"
          ),
        ],
      },
      {
        title: "7. 广告与报酬",
        blocks: [
          p(
            "我们目前不展示第三方广告，也不因网站上列出的产品收取佣金。如果将来引入广告或联盟链接，我们会清楚披露关系，并保持编辑内容与商业安排独立。"
          ),
        ],
      },
      {
        title: "8. 责任限制",
        blocks: [
          p(
            "在法律允许的最大范围内，Policy Vector 不对因依赖本站信息而产生的损失负责。本免责声明不排除依法不能排除的责任。"
          ),
        ],
      },
      {
        title: "9. 联系",
        blocks: [
          p("关于本免责声明的问题：contact@policy-vector.com。"),
        ],
      },
    ],
    email: EMAIL,
  },
};

const zhTW: Record<LegalSlug, LegalDoc> = {
  privacy: {
    title: "隱私政策",
    description: "Policy Vector 如何收集、使用和保護個人資料。",
    updated: "2026 年 12 月 6 日",
    intro:
      "Policy Vector（下稱「Policy Vector」或「我們」）是一個獨立的保險產品研究網站。本政策說明我們收集哪些個人資料、為何收集，以及您可以作出的選擇。本政策適用於 policy-vector.com 及其各語言版本。",
    sections: [
      {
        title: "1. 我們收集的資料",
        blocks: [
          p("我們只收集營運和改進服務所需的資料。"),
          ul(
            "帳戶資料：註冊或登入時的電子郵件、使用者名稱和認證資料。認證服務由 Supabase 提供。",
            "您提交的內容：討論、評論、更正請求以及您發送給我們的郵件。",
            "使用資料：瀏覽頁面、搜尋、對比的產品、根據 IP 位址推算的粗略位置、瀏覽器和裝置類型、來源頁面。這些資料透過 Google Analytics 4 收集。",
            "偏好資料：語言選擇和 Cookie 同意選擇。",
            "技術資料：伺服器日誌、安全事件和對比額度記錄。"
          ),
        ],
      },
      {
        title: "2. 我們如何使用資料",
        blocks: [
          ul(
            "提供、保護和維護網站及您的帳戶。",
            "展示您選擇發佈的討論和評論。",
            "執行對比次數限制並防止濫用。",
            "回覆問題、更正請求和隱私請求。",
            "了解整體使用情況，改進產品頁和對比頁。",
            "履行法律義務並執行我們的條款。"
          ),
        ],
      },
      {
        title: "3. Cookie 與統計",
        blocks: [
          p("我們使用少量 Cookie 和瀏覽器儲存。"),
          ul(
            "NEXT_LOCALE — 記住您的語言選擇，最長保存 1 年。",
            "pv_consent — 記住您接受還是拒絕統計 Cookie，最長保存 1 年。",
            "_ga 和 _ga_<id> — Google Analytics 4 用於統計造訪和互動的 Cookie。僅在您同意統計後設定，最長保存 24 個月。如果您拒絕統計，Google Analytics 會以「拒絕分析儲存」的同意模式運作，不設定這些 Cookie。",
            "Supabase 認證權杖保存在瀏覽器儲存中，用於保持登入狀態。"
          ),
          p(
            "我們目前不使用廣告 Cookie。如果將來引入廣告，我們會更新本政策，並在需要時透過 Google 認證的同意管理平台徵求同意。"
          ),
        ],
      },
      {
        title: "4. 法律依據",
        blocks: [
          p(
            "在法律要求提供法律依據的情況下，我們依據：履行合約（提供帳戶和您請求的功能）；合法利益（安全、服務改進和了解整體使用情況）；同意（統計 Cookie 和可選通訊）；以及法律義務。"
          ),
        ],
      },
      {
        title: "5. 共享",
        blocks: [
          ul(
            "Google Analytics 4 — 使用統計。",
            "Supabase — 認證和資料庫服務。",
            "Cloudflare R2 — PDF 儲存和簽名交付。",
            "營運網站的託管和基礎設施服務商。",
            "法律要求時的專業顧問或主管機關。"
          ),
          p("我們不出售個人資料。"),
        ],
      },
      {
        title: "6. 跨境傳輸",
        blocks: [
          p(
            "我們的服務商可能在您所在國家或地區以外處理資料。在需要時，我們會採用標準合約條款等適當保障措施。"
          ),
        ],
      },
      {
        title: "7. 保存期限",
        blocks: [
          p(
            "帳戶資料在帳戶存續期間保存。討論和評論在刪除或移除前保存。統計資料按 Google Analytics 配置的保留期保存（目前最長 14 個月）。伺服器日誌僅為安全和故障排查短期保存。"
          ),
        ],
      },
      {
        title: "8. 您的權利",
        blocks: [
          p(
            "根據您所在地的法律，您可能有權存取、更正、刪除、限制或反對處理、取得可攜副本，或撤回同意。請聯絡我們行使這些權利。您也可以向當地資料保護主管機關投訴。"
          ),
        ],
      },
      {
        title: "9. 安全",
        blocks: [
          p(
            "我們使用存取控制、加密連線和信譽良好的服務商。但任何傳輸或儲存方式都無法保證絕對安全。"
          ),
        ],
      },
      {
        title: "10. 兒童",
        blocks: [
          p(
            "本服務面向成年人，不面向 18 歲以下兒童。如果您認為兒童向我們提供了個人資料，請聯絡我們刪除。"
          ),
        ],
      },
      {
        title: "11. 政策更新",
        blocks: [
          p(
            "我們可能更新本政策。頁面頂部的日期為最新版本日期。重大變更會在網站上提示。"
          ),
        ],
      },
      {
        title: "12. 聯絡我們",
        blocks: [p("問題或請求：contact@policy-vector.com。")],
      },
    ],
    email: EMAIL,
  },

  terms: {
    title: "服務條款",
    description: "使用 Policy Vector 的規則以及我們所提供資料的限制。",
    updated: "2026 年 12 月 6 日",
    intro:
      "本條款適用於您對 policy-vector.com 及其各語言版本的使用。使用本網站即表示您同意本條款；如不同意，請勿使用。",
    sections: [
      {
        title: "1. 服務內容",
        blocks: [
          p(
            "Policy Vector 是一個獨立研究網站，將保險公司官方產品手冊中的資料整理為結構化資料並用於對比。我們不銷售保險產品，也不提供個人化的保險、財務、投資或法律建議。"
          ),
        ],
      },
      {
        title: "2. 使用規則",
        blocks: [
          ul(
            "僅將本網站用於合法目的。",
            "不得試圖未經授權存取帳戶、系統或資料。",
            "不得以過載或干擾服務的方式使用自動化手段；符合我們 robots.txt 的常規搜尋引擎和 AI 爬蟲存取除外。",
            "不得上傳惡意軟體、冒充他人或干擾其他使用者。",
            "遵守適用於您的法律。"
          ),
        ],
      },
      {
        title: "3. 帳戶",
        blocks: [
          p(
            "您必須提供準確資料並妥善保管登入憑證。您對帳戶下的活動負責。對於違反本條款或給服務、其他使用者帶來風險的帳戶，我們可能暫停或終止。"
          ),
        ],
      },
      {
        title: "4. 使用者內容",
        blocks: [
          p(
            "您保留對討論、評論及其他提交內容的所有權。您授予我們非專屬許可，以便託管、展示、排版和審核這些內容。內容不得違法、誤導、侵權或有害。我們可在必要時刪除內容並限制帳戶。"
          ),
        ],
      },
      {
        title: "5. 智慧財產權",
        blocks: [
          p(
            "網站設計、原創文字和資料編排歸 Policy Vector 或其授權方所有。保險公司名稱、標誌和商標歸各自權利人所有。產品手冊和保單文件歸保險公司所有，僅供參考。除法律允許外，不得大規模複製本站內容。"
          ),
        ],
      },
      {
        title: "6. 第三方內容和連結",
        blocks: [
          p(
            "我們連結到保險公司官網、產品手冊和其他第三方資源。我們無法控制這些資源，也不對其內容、可用性或準確性負責。購買前請始終向保險公司和官方保單文件核實。"
          ),
        ],
      },
      {
        title: "7. 免責聲明",
        blocks: [
          p(
            "本服務按「現狀」和「可用」狀態提供。我們不保證資料完整、最新或無錯誤，也不保證網站不中斷。官方保單文件、利益演示和保險公司的核保決定優先於本站資料。非保證利益不受保證。"
          ),
        ],
      },
      {
        title: "8. 責任限制",
        blocks: [
          p(
            "在法律允許的最大範圍內，我們不對間接、附帶或後果性損失負責，也不對依賴本站資料作出的決定負責。本條款不排除依法不能排除的責任。"
          ),
        ],
      },
      {
        title: "9. 變更與終止",
        blocks: [
          p(
            "我們可能變更、暫停或停止全部或部分網站，也可能更新本條款；頂部日期為最新版本。變更後繼續使用即表示接受更新後的條款。"
          ),
        ],
      },
      {
        title: "10. 適用法律與聯絡",
        blocks: [
          p(
            "本條款適用營運方主要營業地所適用的法律，不考慮衝突法規則。本條款不限制您根據居住地消費者法律享有的強制性權利。問題請聯絡：contact@policy-vector.com。"
          ),
        ],
      },
    ],
    email: EMAIL,
  },

  about: {
    title: "關於 Policy Vector",
    description:
      "Policy Vector 如何建構面向香港與中國內地、可回溯來源的保險產品資料庫。",
    updated: "2026 年 12 月 6 日",
    intro:
      "Policy Vector 是一個獨立研究專案，把保險公司官方產品手冊整理為結構化、可對比的資料。",
    sections: [
      {
        title: "我們做什麼",
        blocks: [
          p(
            "我們收集香港和中國內地保險公司發佈的官方產品手冊，把披露的產品條款抽取為統一結構，並以英文、簡體中文和繁體中文發佈產品頁和並排對比。"
          ),
        ],
      },
      {
        title: "產品資料如何建構",
        blocks: [
          ul(
            "每個產品都必須有保險公司官方產品手冊 PDF；無法核實官方來源的產品不會收錄。",
            "我們記錄來源頁面、PDF 位址和 SHA-256 指紋，並為關鍵欄位保留頁碼引用。",
            "披露的保障、幣種、繳費期、保證與非保證價值、回本年及演示回報會被正規化為統一向量。",
            "自動校驗會檢查欄位類型、必需模組和證據連結是否與原文對應。",
            "停售、重複或無法核實來源的產品會標記為 noindex，並從 sitemap 中排除。"
          ),
        ],
      },
      {
        title: "覆蓋範圍",
        blocks: [
          p(
            "目前產品庫以香港和中國內地主要保險公司的重疾險和儲蓄險為主。每個產品頁顯示地區、幣種、產品類型和官方來源。只有雙方都有足夠已核實欄位時，才會產生對比頁。"
          ),
        ],
      },
      {
        title: "我們不做什麼",
        blocks: [
          p(
            "我們不銷售保險、不安排投保、不提供個人化建議，也不替代保險公司的官方文件。我們不會用第三方摘要或未經核實的資料替代官方手冊。"
          ),
        ],
      },
      {
        title: "更正",
        blocks: [
          p(
            "如果產品名稱、數字或來源連結有誤，請發送頁面 URL 和顯示正確資料的官方文件至 contact@policy-vector.com。更正會在發佈前對照原始來源覆核。"
          ),
        ],
      },
      {
        title: "聯絡",
        blocks: [p("一般查詢：contact@policy-vector.com。")],
      },
    ],
    email: EMAIL,
  },

  contact: {
    title: "聯絡 Policy Vector",
    description:
      "如何就更正、隱私請求、合作或媒體事宜聯絡 Policy Vector。",
    updated: "2026 年 12 月 6 日",
    intro:
      "最快的聯絡方式是電子郵件。我們會閱讀每一則訊息，但無法提供個人保險建議。",
    sections: [
      {
        title: "更正與移除請求",
        blocks: [
          p(
            "如果產品頁不準確、已過時或不應收錄，請發送頁面 URL、產品名稱和支持您請求的官方文件或保險公司頁面至 contact@policy-vector.com。"
          ),
        ],
      },
      {
        title: "隱私請求",
        blocks: [
          p(
            "如需存取、更正或刪除個人資料，或撤回同意，請使用與帳戶關聯的電子郵件發送至 contact@policy-vector.com。我們可能要求提供資料以核實請求。"
          ),
        ],
      },
      {
        title: "合作與媒體",
        blocks: [
          p(
            "如需研究合作、資料問題或媒體查詢，請發送至 contact@policy-vector.com，並簡要說明需求和截止時間。"
          ),
        ],
      },
      {
        title: "回覆時間",
        blocks: [
          p(
            "我們力爭在五個工作日內回覆。我們無法就保單、理賠或購買決定提供緊急建議；請聯絡保險公司或持牌專業人士。"
          ),
        ],
      },
    ],
    email: EMAIL,
  },

  disclaimer: {
    title: "免責聲明",
    description: "使用 Policy Vector 資料時的重要限制。",
    updated: "2026 年 12 月 6 日",
    intro: "在依賴 Policy Vector 的任何資料前，請閱讀本免責聲明。",
    sections: [
      {
        title: "1. 僅供一般資料",
        blocks: [
          p(
            "Policy Vector 發佈有關保險產品的研究和教育資料，不構成購買、退保或更換任何保單的建議。"
          ),
        ],
      },
      {
        title: "2. 不構成財務或保險建議",
        blocks: [
          p(
            "我們不是您的保險公司、經紀、代理或顧問，也不評估您的需求、負擔能力、稅務狀況或風險承受能力。作出決定前請諮詢持牌保險專業人士。"
          ),
        ],
      },
      {
        title: "3. 以官方文件為準",
        blocks: [
          p(
            "產品摘要和對比來自官方手冊，但可能省略條件、除外責任、等待期、核保規則或費用。保單合約、利益演示和保險公司官方文件始終優先。"
          ),
        ],
      },
      {
        title: "4. 準確性與完整性",
        blocks: [
          p(
            "我們努力保持資料準確和最新，但產品和保險公司網站會變化。我們不保證每個欄位都完整、最新或無錯誤。請始終對照頁面連結的官方來源核實數字。"
          ),
        ],
      },
      {
        title: "5. 非保證利益",
        blocks: [
          p(
            "演示回報、紅利、獎金及其他非保證利益均不受保證。實際結果取決於保險公司表現、費用和未來情況。"
          ),
        ],
      },
      {
        title: "6. 外部連結與 PDF",
        blocks: [
          p(
            "保險公司頁面和 PDF 連結僅供參考。我們不控制、不背書也不對第三方內容負責。PDF 存取可能需要帳戶，並受保險公司自身條款約束。"
          ),
        ],
      },
      {
        title: "7. 廣告與報酬",
        blocks: [
          p(
            "我們目前不展示第三方廣告，也不因網站上列出的產品收取佣金。如果將來引入廣告或聯盟連結，我們會清楚披露關係，並保持編輯內容與商業安排獨立。"
          ),
        ],
      },
      {
        title: "8. 責任限制",
        blocks: [
          p(
            "在法律允許的最大範圍內，Policy Vector 不對因依賴本站資料而產生的損失負責。本免責聲明不排除依法不能排除的責任。"
          ),
        ],
      },
      {
        title: "9. 聯絡",
        blocks: [
          p("關於本免責聲明的問題：contact@policy-vector.com。"),
        ],
      },
    ],
    email: EMAIL,
  },
};

export const LEGAL_DOCS: Record<Locale, Record<LegalSlug, LegalDoc>> = {
  en,
  "zh-CN": zhCN,
  "zh-TW": zhTW,
};
