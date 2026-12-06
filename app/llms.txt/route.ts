import { NextResponse } from "next/server";
import { getIndexableProductVectors } from "@/lib/indexable-products";
import { localizedUrl } from "@/lib/seo";
import type { ProductVectorV24 } from "@/lib/product-vector-registry";

// Read vectors at request time: the standalone build does not ship a database,
// and product additions should appear here without a rebuild.
export const dynamic = "force-dynamic";

function productLine(v: ProductVectorV24): string {
  const zh =
    v.base.product_name_zh_hk ||
    v.base.product_name_zh_cn ||
    v.base.product_name;
  const en = v.base.product_name_en;
  const label = zh && en ? `${zh} / ${en}` : zh || en || v.base.slug;
  const safeLabel = label.replace(/[[\]]/g, "");
  const company = v.base.company_name || v.base.company_slug;
  const region = v.base.region ? `, ${v.base.region}` : "";
  return `- [${safeLabel}](${localizedUrl("en", `/product/${v.base.slug}`)}) — ${company}${region}`;
}

function productSection(
  title: string,
  items: ProductVectorV24[]
): string {
  if (items.length === 0) return "";
  const sorted = [...items].sort((a, b) =>
    (a.base.product_name_en || a.base.slug).localeCompare(
      b.base.product_name_en || b.base.slug
    )
  );
  return `## ${title} (${items.length})\n\n${sorted
    .map(productLine)
    .join("\n")}\n`;
}

export async function GET() {
  const vectors = await getIndexableProductVectors();
  const criticalIllness = vectors.filter(
    (v) => v.base.category === "critical_illness"
  );
  const savings = vectors.filter((v) => v.base.category === "savings");

  const body = `# Policy Vector

> Independent insurance product database for Hong Kong and mainland China. Every product record is extracted from an official insurer brochure PDF, and each page retains its source URL, page references and PDF SHA-256.

Policy Vector is built for comparison: product pages expose coverage, currency, premium term, guaranteed and non-guaranteed values, break-even year and official source links. Comparison pages are generated only when both products have enough verified fields.

## Core pages

- [Home](${localizedUrl("en", "/")})
- [All products](${localizedUrl("en", "/products")})
- [Critical illness products](${localizedUrl("en", "/products/critical-illness")})
- [Savings products](${localizedUrl("en", "/products/savings")})
- [Comparisons](${localizedUrl("en", "/compare")})
- [Insurers](${localizedUrl("en", "/companies")})
- [Premium calculator](${localizedUrl("en", "/calculator")})
- [Glossary](${localizedUrl("en", "/glossary")})
- [About Policy Vector](${localizedUrl("en", "/about")})
- [Contact](${localizedUrl("en", "/contact")})
- [Privacy Policy](${localizedUrl("en", "/privacy")})
- [Terms of Service](${localizedUrl("en", "/terms")})
- [Disclaimer](${localizedUrl("en", "/disclaimer")})
- [XML sitemap](${localizedUrl("en", "/sitemap.xml")})

${productSection("Critical illness products", criticalIllness)}
${productSection("Savings products", savings)}
## Sourcing and citation

- Product data is extracted only from official insurer product brochures.
- Each product page links to its insurer and records the source PDF URL and SHA-256.
- PDF files are served through signed URLs; the public product page remains the canonical citation.
- Pages for discontinued, duplicate or source-unverified products are marked noindex and excluded from the sitemap.
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
}
