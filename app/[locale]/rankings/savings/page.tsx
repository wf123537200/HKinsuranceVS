import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildMetadata } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const localeTyped = locale as Locale;
  const t = await getTranslations({ locale: localeTyped, namespace: "rankings" });
  return buildMetadata({
    path: "/rankings/savings",
    locale: localeTyped,
    title: t("savingsTitle"),
    description: t("savingsDescription"),
    robots: { index: false, follow: false },
  });
}

export default async function RankingsSavingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "rankings",
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-24 text-center">
      <p className="text-xs uppercase tracking-wider text-gray-400 mb-2">
        {t("savingsTitle")}
      </p>
      <h1 className="text-3xl font-bold text-gray-900 mb-3">
        {t("savingsTitle")}
      </h1>
      <p className="text-gray-600 mb-6">
        {t("unavailable")}{" "}
        <Link
          href="/products/savings"
          className="text-blue-600 hover:text-blue-700 mx-1"
        >
          {t("savingsList")}
        </Link>
        /
        <Link
          href="/compare/savings"
          className="text-blue-600 hover:text-blue-700 mx-1"
        >
          {t("savingsCompare")}
        </Link>
      </p>
      <div className="inline-block px-3 py-1 text-xs rounded-full bg-gray-100 text-gray-500">
        {t("hidden")}
      </div>
    </div>
  );
}
