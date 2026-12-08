// components/RelatedComparisons.tsx
//
// Internal-link section shown at the bottom of /compare/[slug] pages.
//
// Renders up to N other comparisons in the same category, excluding the
// current pair. Comparisons that include a discontinued product are moved
// into a collapsed group at the end.

import Link from "next/link";
import type { Locale } from "@/i18n/config";
import CollapsibleDiscontinuedSection from "./CollapsibleDiscontinuedSection";

export interface RelatedComparisonItem {
  slug: string;
  /** Pre-rendered localized anchor text (with {other} already substituted). */
  anchor: string;
  /** Localized display name of the OTHER product. */
  otherName: string;
  /** Localized display name of the OTHER company's name. */
  otherCompanyName: string;
  /** Localized category label. */
  categoryLabel: string;
  /** Localized "Discontinued" badge for the named product, when applicable. */
  discontinuedLabel?: string | null;
}

interface Props {
  locale: Locale;
  title: string;
  items: RelatedComparisonItem[];
  discontinuedTitle?: string;
  discontinuedHint?: string;
}

export default function RelatedComparisons({
  locale,
  items,
  title,
  discontinuedTitle = "Comparisons with discontinued products",
  discontinuedHint = "Show",
}: Props) {
  if (!items.length) return null;
  const prefix = locale === "en" ? "" : `/${locale}`;
  const active = items.filter((it) => !it.discontinuedLabel);
  const discontinued = items.filter((it) => it.discontinuedLabel);

  const renderItem = (it: RelatedComparisonItem) => (
    <Link
      key={it.slug}
      href={`${prefix}/compare/${it.slug}`}
      className="block p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all"
    >
      <p className="font-semibold text-gray-900">
        {it.anchor}
        {it.discontinuedLabel && (
          <span className="ml-2 inline-block rounded bg-red-100 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-red-700">
            {it.discontinuedLabel}
          </span>
        )}
      </p>
      <p className="text-xs text-gray-500 mt-1">
        {it.otherCompanyName} · {it.categoryLabel}
      </p>
    </Link>
  );

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">{title}</h2>
      {active.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {active.map(renderItem)}
        </div>
      )}
      {discontinued.length > 0 && (
        <CollapsibleDiscontinuedSection
          title={discontinuedTitle}
          count={discontinued.length}
          hint={discontinuedHint}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {discontinued.map(renderItem)}
          </div>
        </CollapsibleDiscontinuedSection>
      )}
    </section>
  );
}
