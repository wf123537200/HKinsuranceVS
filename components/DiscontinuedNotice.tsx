import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type {
  ProductSalesStatus,
  SalesStatusNoteKey,
} from "@/lib/product-sales-status";

const TEXT = {
  "zh-CN": {
    heading: "此产品已停售",
    bodyWithDate: (date: string) =>
      `该产品已于 ${date} 停售，页面内容仅供历史参考，不再代表当前在售产品。`,
    body: "该产品已停售，页面内容仅供历史参考，不再代表当前在售产品。",
    successor: "后继产品",
    source: "查看官网停售信息",
    compareHeading: "此对比包含已停售产品",
    compareBody: "以下产品已停售，对比数据仅供历史参考：",
    notes: {
      replacedByNewGeneration: "官网产品页已下架，由新一代产品取代。",
      removedFromOfficialSite: "官网已无该产品的在售页面。",
      listedAsStopped: "官网产品状态为「停售」。",
    },
  },
  "zh-TW": {
    heading: "此產品已停售",
    bodyWithDate: (date: string) =>
      `該產品已於 ${date} 停售，頁面內容僅供歷史參考，不再代表目前銷售產品。`,
    body: "該產品已停售，頁面內容僅供歷史參考，不再代表目前銷售產品。",
    successor: "後續產品",
    source: "查看官網停售資訊",
    compareHeading: "此對比包含已停售產品",
    compareBody: "以下產品已停售，對比資料僅供歷史參考：",
    notes: {
      replacedByNewGeneration: "官網產品頁已下架，由新一代產品取代。",
      removedFromOfficialSite: "官網已無該產品的在售頁面。",
      listedAsStopped: "官網產品狀態為「停售」。",
    },
  },
  en: {
    heading: "This product has been discontinued",
    bodyWithDate: (date: string) =>
      `This product was discontinued on ${date}. This page is kept for historical reference and no longer represents a product currently for sale.`,
    body: "This product has been discontinued. This page is kept for historical reference and no longer represents a product currently for sale.",
    successor: "Successor",
    source: "View official discontinuation notice",
    compareHeading: "This comparison includes discontinued products",
    compareBody:
      "The following products have been discontinued; the comparison is kept for historical reference:",
    notes: {
      replacedByNewGeneration:
        "The official product page has been removed and replaced by a newer generation.",
      removedFromOfficialSite:
        "The official website no longer lists this product for sale.",
      listedAsStopped:
        "The official product list marks this product as discontinued.",
    },
  },
} as const;

type Text = (typeof TEXT)[Locale];

function getText(locale: Locale): Text {
  return TEXT[locale] ?? TEXT["zh-CN"];
}

function noteText(locale: Locale, key?: SalesStatusNoteKey): string | null {
  if (!key) return null;
  return getText(locale).notes[key] ?? null;
}

function localePrefix(locale: Locale): string {
  return locale === "en" ? "" : `/${locale}`;
}

export function DiscontinuedBanner({
  locale,
  status,
}: {
  locale: Locale;
  status: ProductSalesStatus;
}) {
  const t = getText(locale);
  const note = noteText(locale, status.noteKey);
  const prefix = localePrefix(locale);
  return (
    <div
      role="note"
      className="mb-6 rounded-lg border-2 border-red-300 bg-red-50 p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
          !
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-bold tracking-wide text-white">
              {locale === "en" ? "DISCONTINUED" : "已停售"}
            </span>
            <h2 className="text-base font-bold text-red-900">{t.heading}</h2>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-red-800">
            {status.stoppedOn ? t.bodyWithDate(status.stoppedOn) : t.body}
          </p>
          {note && (
            <p className="mt-1 text-sm leading-relaxed text-red-800">{note}</p>
          )}
          {status.successorName && (
            <p className="mt-1 text-sm text-red-900">
              {t.successor}
              {": "}
              {status.successorSlug ? (
                <Link
                  href={`${prefix}/product/${status.successorSlug}`}
                  className="font-medium underline underline-offset-2 hover:text-red-700"
                >
                  {status.successorName}
                </Link>
              ) : (
                <span className="font-medium">{status.successorName}</span>
              )}
            </p>
          )}
          {status.sourceUrl && (
            <a
              href={status.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-xs font-medium text-red-700 underline underline-offset-2 hover:text-red-900"
            >
              {t.source} &rarr;
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function CompareDiscontinuedNotice({
  locale,
  items,
}: {
  locale: Locale;
  items: Array<{ name: string; status: ProductSalesStatus }>;
}) {
  if (items.length === 0) return null;
  const t = getText(locale);
  return (
    <div
      role="note"
      className="mb-6 rounded-lg border-2 border-red-300 bg-red-50 p-4"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
          !
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-bold tracking-wide text-white">
              {locale === "en" ? "DISCONTINUED" : "已停售"}
            </span>
            <h2 className="text-base font-bold text-red-900">
              {t.compareHeading}
            </h2>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-red-800">
            {t.compareBody}
          </p>
          <ul className="mt-1 space-y-0.5 text-sm text-red-800">
            {items.map((item) => (
              <li key={item.name}>
                <span className="font-medium">{item.name}</span>
                {item.status.stoppedOn ? `（${item.status.stoppedOn}）` : ""}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
