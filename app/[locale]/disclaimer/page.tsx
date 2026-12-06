import type { Metadata } from "next";
import { LEGAL_DOCS } from "@/lib/legal-content";
import type { Locale } from "@/i18n/config";
import { buildMetadata } from "@/lib/seo";
import LegalPage from "@/components/LegalPage";

const SLUG = "disclaimer" as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const localeTyped = locale as Locale;
  const doc = LEGAL_DOCS[localeTyped]?.[SLUG] ?? LEGAL_DOCS.en[SLUG];
  return buildMetadata({
    path: `/${SLUG}`,
    locale: localeTyped,
    title: doc.title,
    description: doc.description,
  });
}

export default async function DisclaimerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const docs = LEGAL_DOCS[locale as Locale] ?? LEGAL_DOCS.en;
  return <LegalPage doc={docs[SLUG]} />;
}
