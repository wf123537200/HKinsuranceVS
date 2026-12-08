// components/RelatedProductsByCategory.tsx
//
// Internal-link section shown at the bottom of /product/[slug] pages.
//
// Lists other products in the SAME category (Critical Illness or Savings),
// excluding the current product and excluding products from the SAME
// company (those are already shown by the existing "Other selected
// products from this company" section).
//
// On-sale products are shown first; discontinued products are moved into a
// collapsed group at the end so historical items do not dominate the page.

import Link from "next/link";
import CollapsibleDiscontinuedSection from "./CollapsibleDiscontinuedSection";

export interface RelatedByCategoryItem {
  slug: string;
  name: string;
  companyName: string;
  categoryLabel: string;
  /** Localized "Discontinued" badge; null/undefined for on-sale products. */
  discontinuedLabel?: string | null;
}

interface Props {
  title: string;
  items: RelatedByCategoryItem[];
  emptyText?: string;
  discontinuedTitle?: string;
  discontinuedHint?: string;
}

export default function RelatedProductsByCategory({
  title,
  items,
  emptyText,
  discontinuedTitle = "Discontinued products",
  discontinuedHint = "Show",
}: Props) {
  const active = items.filter((it) => !it.discontinuedLabel);
  const discontinued = items.filter((it) => it.discontinuedLabel);

  const renderItem = (it: RelatedByCategoryItem) => (
    <Link
      key={it.slug}
      href={`/product/${it.slug}`}
      className="block p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all"
    >
      <p className="font-semibold text-gray-900 mb-1">
        {it.name}
        {it.discontinuedLabel && (
          <span className="ml-2 inline-block rounded bg-red-100 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-red-700">
            {it.discontinuedLabel}
          </span>
        )}
      </p>
      <p className="text-xs text-gray-500">{it.companyName}</p>
      <span className="inline-block mt-2 px-2 py-0.5 text-xs bg-blue-50 text-blue-700 rounded">
        {it.categoryLabel}
      </span>
    </Link>
  );

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">{title}</h2>
      {items.length === 0 ? (
        emptyText ? <p className="text-sm text-gray-500">{emptyText}</p> : null
      ) : (
        <>
          {active.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {active.map(renderItem)}
            </div>
          )}
          {discontinued.length > 0 && (
            <CollapsibleDiscontinuedSection
              title={discontinuedTitle}
              count={discontinued.length}
              hint={discontinuedHint}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {discontinued.map(renderItem)}
              </div>
            </CollapsibleDiscontinuedSection>
          )}
        </>
      )}
    </section>
  );
}
