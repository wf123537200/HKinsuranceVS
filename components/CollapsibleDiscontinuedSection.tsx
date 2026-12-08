import type { ReactNode } from "react";

interface Props {
  title: string;
  count: number;
  hint?: string;
  children: ReactNode;
}

export default function CollapsibleDiscontinuedSection({
  title,
  count,
  hint,
  children,
}: Props) {
  return (
    <details className="mt-6 rounded-xl border border-gray-200 bg-gray-50">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
          <span className="inline-block rounded bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
            {count}
          </span>
          {title}
        </span>
        {hint && <span className="text-xs text-gray-500">{hint}</span>}
      </summary>
      <div className="border-t border-gray-200 p-4">{children}</div>
    </details>
  );
}
