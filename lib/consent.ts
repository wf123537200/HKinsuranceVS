export type Consent = "accepted" | "rejected";

export const CONSENT_COOKIE = "pv_consent";

export function readConsentCookie(): Consent | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    /(?:^|;\s*)pv_consent=(accepted|rejected)(?:;|$)/
  );
  return (match?.[1] as Consent | undefined) ?? null;
}

export function writeConsentCookie(value: Consent) {
  document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function clearAnalyticsCookies() {
  const host = location.hostname.replace(/^www\./, "");
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0].trim();
    if (!name.startsWith("_ga") && name !== "_gid") continue;
    document.cookie = `${name}=; path=/; max-age=0`;
    document.cookie = `${name}=; path=/; domain=.${host}; max-age=0`;
  }
}

export function clearConsentCookie() {
  document.cookie = `${CONSENT_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
