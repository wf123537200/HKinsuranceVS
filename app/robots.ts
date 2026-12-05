// app/robots.ts — Next.js App Router convention file. Outputs /robots.txt.
//
// Strategy:
//   - Default: allow everything except admin / login / api / Next.js internals.
//   - Same disallow rules across each locale prefix so the sitemap-flat URL
//     space doesn't accidentally let crawlers index /admin under /zh-CN/.
//   - Sitemap: absolute URL pointing to Step 4's sitemap.xml.

import type { MetadataRoute } from "next";
import { locales } from "../i18n/config";
import { siteUrl } from "../lib/seo";

const DEFAULT_LOCALE = "en"; // localePrefix: "as-needed" hides "en" prefix

// Paths that should never be indexed, regardless of locale.
const DISALLOW_PATHS = [
  "/admin",
  "/admin/",
  "/login",
  "/login/",
  "/api",
  "/api/",
  "/_next",
  "/_next/",
];

// Explicitly welcome AI answer engines and assistants. The wildcard rule
// already allows them, but naming them documents the intent and keeps the
// admin/login/api exclusions in one place.
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "cohere-ai",
  "Meta-ExternalAgent",
  "Amazonbot",
];

function disallowForLocale(locale: string): string[] {
  return DISALLOW_PATHS.map((p) =>
    locale === DEFAULT_LOCALE ? p : `/${locale}${p}`
  );
}

function buildRules(): MetadataRoute.Robots {
  const rules: MetadataRoute.Robots["rules"] = [];
  const allDisallow = new Set<string>();

  for (const locale of locales) {
    const userAgentRules = disallowForLocale(locale);
    for (const p of userAgentRules) allDisallow.add(p);

    rules.push({
      userAgent: "*",
      allow: locale === DEFAULT_LOCALE ? "/" : `/${locale}/`,
      disallow: userAgentRules,
    });
  }

  const aiDisallow = [...allDisallow];
  for (const userAgent of AI_CRAWLERS) {
    rules.push({
      userAgent,
      allow: ["/", "/zh-CN/", "/zh-TW/"],
      disallow: aiDisallow,
    });
  }

  return {
    rules,
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}

export default function robots(): MetadataRoute.Robots {
  return buildRules();
}
