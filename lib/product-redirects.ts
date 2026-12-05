// Product slug hygiene: redirects and non-indexable pages.
//
// Keep this module dependency-free so next.config.ts can import it.

/** Old / duplicate slugs -> canonical slug. */
export const PRODUCT_REDIRECTS: Record<string, string> = {
  // Duplicate of cpic-jinshengwuyou-kids (same product, two extractions).
  "cpic-jinshengwuyou-2024-kids": "cpic-jinshengwuyou-kids",
  // Three slugs for the same Ping An product; 2025-ci is the current vector.
  "pingan-ruyi-quanneng-ci": "pingan-ruyi-quanneng-2025-ci",
  "pingan-ruyi-quanneng-main": "pingan-ruyi-quanneng-2025-ci",
};

/**
 * Pages that exist but must not be indexed:
 * - redirect sources above,
 * - duplicate products,
 * - product/PDF mismatches,
 * - unpublished products that still have a vector,
 * - vectors whose PDF is not from the insurer's official site.
 */
export const NON_INDEXABLE_PRODUCT_SLUGS = new Set<string>([
  ...Object.keys(PRODUCT_REDIRECTS),
  "cpic-jinshengwuyou-2024-kids",
  "pingan-fuli-20-ci",
  "manulife-manucentury",
  "taikang-zengduoduo",
  "cpic-evergreen-whole-life",
  "manulife-incomeguard-ci",
  "new-china-life-jiankang-wuyou",
  // Source verification failed: no official URL / official file replaced / 403.
  "fwd-noble-fortune",
  "fwd-crisis-u-supporter",
  "manulife-prestige-achiever",
]);

export function isNonIndexableProduct(slug: string): boolean {
  return NON_INDEXABLE_PRODUCT_SLUGS.has(slug);
}
