import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { buildMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const localeTyped = locale as Locale;
  const t = await getTranslations({ locale: localeTyped, namespace: "register" });
  return buildMetadata({
    path: "/register",
    locale: localeTyped,
    title: t("title"),
    description: t("description"),
    robots: { index: false, follow: false },
  });
}

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return children;
}
