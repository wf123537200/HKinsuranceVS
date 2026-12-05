// Products that insurers have stopped selling.
//
// Sources (checked 2026-12-05):
// - Ping An Life product-status API: planSalesStatus / endDate
// - Taikang Life: https://www.taikanglife.com/publicinfonew/basicnew/pubproduct/commonprodinfonew/list_542_1.html
// - CPIC Life: /xrsbx/gkxxpl/jbxx/gsgk/jydbxcpmljtk/tbcp/sx/ and .../tbcp/jkx/
// - New China Life: https://www.newchinalife.com/node/372
//
// Keep this module dependency-free: it is imported by client components.

import type { Locale } from "@/i18n/config";

export type SalesStatusKind = "discontinued" | "replaced";

export type SalesStatusNoteKey =
  | "replacedByNewGeneration"
  | "removedFromOfficialSite"
  | "listedAsStopped";

export interface ProductSalesStatus {
  kind: SalesStatusKind;
  /** Official stop date (YYYY-MM-DD) when the insurer publishes one. */
  stoppedOn?: string;
  /** Successor product, when the insurer's current line replaces this one. */
  successorSlug?: string;
  successorName?: string;
  noteKey?: SalesStatusNoteKey;
  /** Official insurer page that documents the stop status. */
  sourceUrl?: string;
}

export const PRODUCT_SALES_STATUS: Record<string, ProductSalesStatus> = {
  // Ping An Life — product-status API, planSalesStatus=停售.
  "ping-an-shengshi-jinyue-premium": {
    kind: "discontinued",
    stoppedOn: "2023-08-01",
    successorSlug: "pingan-shengshi-jinyue-zunxiang-26II",
    successorName: "平安盛世金越尊享版26Ⅱ终身寿险（分红型）",
  },
  "pingan-ruyi-quanneng-2025-ci": {
    kind: "discontinued",
    stoppedOn: "2025-08-01",
  },
  "pingan-yuxiang-jinyue-2025": {
    kind: "discontinued",
    stoppedOn: "2025-09-01",
  },
  "pingan-fuli-20-ci": {
    kind: "discontinued",
    stoppedOn: "2021-02-01",
  },
  "pingan-ruyi-quanneng-ci": {
    kind: "discontinued",
    stoppedOn: "2024-09-01",
  },

  // Taikang Life — 停售产品 list with 停售时间.
  "taikang-xinxingshijia-2026-qingdianban": {
    kind: "discontinued",
    stoppedOn: "2026-06-30",
    sourceUrl:
      "https://www.taikanglife.com/publicinfonew/basicnew/pubproduct/commonprodinfonew/list_542_1.html",
  },
  "taikang-xinxingshijia-2026-zunxiangban-b": {
    kind: "discontinued",
    stoppedOn: "2026-06-30",
    sourceUrl:
      "https://www.taikanglife.com/publicinfonew/basicnew/pubproduct/commonprodinfonew/list_542_1.html",
  },
  "taikang-lexiangjiankang-kids": {
    kind: "discontinued",
    stoppedOn: "2025-08-31",
    sourceUrl:
      "https://www.taikanglife.com/publicinfonew/basicnew/pubproduct/commonprodinfonew/list_542_1.html",
  },
  "taikang-zunxiang-shijia-flagship": {
    kind: "discontinued",
    stoppedOn: "2024-07-31",
    sourceUrl:
      "https://www.taikanglife.com/publicinfonew/basicnew/pubproduct/commonprodinfonew/list_542_1.html",
  },
  "taikang-zunxiang-shijia-zeng-e": {
    kind: "discontinued",
    stoppedOn: "2024-08-31",
    sourceUrl:
      "https://www.taikanglife.com/publicinfonew/basicnew/pubproduct/commonprodinfonew/list_542_1.html",
  },

  // CPIC Life — 停办产品 lists (sx = 寿险, jkx = 健康险).
  "cpic-jinshengwuyou-kids": {
    kind: "discontinued",
    stoppedOn: "2025-07-31",
    sourceUrl:
      "https://www.cpic.com.cn/xrsbx/gkxxpl/jbxx/gsgk/jydbxcpmljtk/tbcp/jkx/",
  },
  // Duplicate extraction of the same product; the page redirects.
  "cpic-jinshengwuyou-2024-kids": {
    kind: "discontinued",
    stoppedOn: "2025-07-31",
  },
  "cpic-wenyingjinsheng-ci": {
    kind: "discontinued",
    stoppedOn: "2024-08-31",
    sourceUrl:
      "https://www.cpic.com.cn/xrsbx/gkxxpl/jbxx/gsgk/jydbxcpmljtk/tbcp/jkx/",
  },
  "cpic-xiangbanzhizun-2024s": {
    kind: "discontinued",
    stoppedOn: "2025-08-31",
    sourceUrl:
      "https://www.cpic.com.cn/xrsbx/gkxxpl/jbxx/gsgk/jydbxcpmljtk/tbcp/sx/",
  },
  "cpic-evergreen-whole-life": {
    kind: "discontinued",
    stoppedOn: "2024-08-31",
    sourceUrl:
      "https://www.cpic.com.cn/xrsbx/gkxxpl/jbxx/gsgk/jydbxcpmljtk/tbcp/sx/",
  },

  // New China Life — official product list marks the status as 停售;
  // the list does not publish a stop date.
  "new-china-life-rongyao-shijia": {
    kind: "discontinued",
    noteKey: "listedAsStopped",
    sourceUrl: "https://www.newchinalife.com/node/372",
  },

  // FWD — the official product page is gone / replaced.
  "fwd-wealthicon-supreme-iii": {
    kind: "replaced",
    successorName: "盈聚传承寿险计划 V",
    noteKey: "replacedByNewGeneration",
  },
  "fwd-noble-fortune": {
    kind: "discontinued",
    noteKey: "removedFromOfficialSite",
  },

  // Manulife — no longer listed for sale on the official site.
  "manulife-manucentury": {
    kind: "discontinued",
    noteKey: "removedFromOfficialSite",
  },
};

export function getProductSalesStatus(
  slug: string
): ProductSalesStatus | undefined {
  return PRODUCT_SALES_STATUS[slug];
}

export function isDiscontinuedProduct(slug: string): boolean {
  return slug in PRODUCT_SALES_STATUS;
}

export function salesStatusBadgeLabel(locale: Locale): string {
  if (locale === "en") return "Discontinued";
  return "已停售";
}

export function compareHasDiscontinuedProduct(...slugs: string[]): boolean {
  return slugs.some(isDiscontinuedProduct);
}
