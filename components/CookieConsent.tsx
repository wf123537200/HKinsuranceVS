"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  clearAnalyticsCookies,
  readConsentCookie,
  writeConsentCookie,
  type Consent,
} from "@/lib/consent";

function updateGoogleConsent(granted: boolean) {
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push([
    "consent",
    "update",
    {
      analytics_storage: granted ? "granted" : "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    },
  ]);
}

export default function CookieConsent() {
  const t = useTranslations("legal");
  const [choice, setChoice] = useState<Consent | null | undefined>(undefined);

  useEffect(() => {
    const stored = readConsentCookie();
    setChoice(stored);
    if (stored === "accepted") updateGoogleConsent(true);
  }, []);

  if (choice !== null) return null;

  const decide = (value: Consent) => {
    writeConsentCookie(value);
    if (value === "rejected") clearAnalyticsCookies();
    updateGoogleConsent(value === "accepted");
    setChoice(value);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t("cookieTitle")}
      className="fixed inset-x-0 bottom-0 z-[60] p-4"
    >
      <div className="mx-auto max-w-3xl rounded-xl border border-gray-200 bg-white p-4 shadow-lg sm:flex sm:items-center sm:gap-4">
        <p className="flex-1 text-sm leading-6 text-gray-700">
          {t("cookieText")}{" "}
          <Link href="/privacy" className="text-blue-700 underline">
            {t("learnMore")}
          </Link>
        </p>
        <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
          <button
            type="button"
            onClick={() => decide("rejected")}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {t("reject")}
          </button>
          <button
            type="button"
            onClick={() => decide("accepted")}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            {t("accept")}
          </button>
        </div>
      </div>
    </div>
  );
}
