"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/config";
import { salesStatusBadgeLabel } from "@/lib/product-sales-status";
import InlineSearch from "./InlineSearch";
import QuickCompareSelector, { type QuickCompareProduct } from "./QuickCompareSelector";
import CollapsibleDiscontinuedSection from "./CollapsibleDiscontinuedSection";

interface Comparison {
  id: string;
  slug: string;
  title: string;
  productA: { displayName: string; company: { displayName: string } };
  productB: { displayName: string; company: { displayName: string } };
  hasDiscontinued?: boolean;
}

interface Props {
  comparisons: Comparison[];
  /** Optional product dataset for the cascading selector under the search bar. */
  selectorProducts?: QuickCompareProduct[];
  /** Base path for the cascading selector's compare URL. Defaults to /compare. */
  selectorBasePath?: string;
}

export default function CompareListWithSearch({
  comparisons,
  selectorProducts,
  selectorBasePath,
}: Props) {
  const tc = useTranslations("common");
  const locale = useLocale() as Locale;
  const discontinuedLabel = salesStatusBadgeLabel(locale);
  const [filtered, setFiltered] = useState(comparisons);

  // Adapt comparisons to work with InlineSearch
  const searchableItems = comparisons.map((c) => ({
    id: c.id,
    displayName: c.title,
    company: { displayName: `${c.productA.company.displayName} vs ${c.productB.company.displayName}` },
    region: "",
    summary: `${c.productA.displayName} vs ${c.productB.displayName}`,
  }));

  const handleFilter = (items: { id: string; displayName: string; company?: { displayName: string }; region?: string; summary?: string | null }[]) => {
    const ids = new Set(items.map((i) => i.id));
    setFiltered(comparisons.filter((c) => ids.has(c.id)));
  };

  const active = filtered.filter((c) => !c.hasDiscontinued);
  const discontinued = filtered.filter((c) => c.hasDiscontinued);

  const renderCard = (comp: Comparison) => (
    <Link
      key={comp.id}
      href={`/compare/${comp.slug}`}
      className="block p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all"
    >
      <h3 className="font-semibold text-gray-900 text-sm mb-1">
        {comp.title}
        {comp.hasDiscontinued && (
          <span className="ml-2 inline-block rounded bg-red-100 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-red-700">
            {discontinuedLabel}
          </span>
        )}
      </h3>
      <p className="text-xs text-gray-500">{comp.productA.displayName} {tc("vs")} {comp.productB.displayName}</p>
    </Link>
  );

  return (
    <>
      <InlineSearch items={searchableItems} onFilter={handleFilter} />
      {selectorProducts && selectorProducts.length > 0 && (
        <QuickCompareSelector
          leftProducts={selectorProducts}
          rightProducts={selectorProducts}
          basePath={selectorBasePath}
        />
      )}
      {filtered.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No comparisons found.</p>
      ) : (
        <>
          {active.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {active.map(renderCard)}
            </div>
          )}
          {discontinued.length > 0 && (
            <CollapsibleDiscontinuedSection
              title={tc("discontinuedComparisons")}
              count={discontinued.length}
              hint={tc("showDiscontinued")}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {discontinued.map(renderCard)}
              </div>
            </CollapsibleDiscontinuedSection>
          )}
        </>
      )}
    </>
  );
}
