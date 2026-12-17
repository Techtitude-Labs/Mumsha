import Link from "next/link";
import type { BulkStatus, ReviewStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { outlineButton } from "./ui";

export type Query = Record<string, string | string[] | undefined>;

/** The first value of a search parameter, or "". */
export const param = (query: Query, key: string) => [query[key] ?? ""].flat()[0];

export function Pagination({ path, query, page, pageCount, total }: { path: string; query: Query; page: number; pageCount: number; total: number }) {
  const href = (to: number) => {
    const next = new URLSearchParams();
    for (const key of Object.keys(query)) {
      if (key !== "page" && param(query, key)) next.set(key, param(query, key));
    }
    next.set("page", String(to));
    return `${path}?${next}`;
  };
  return (
    <nav aria-label="Pages" className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">
        {total} result{total === 1 ? "" : "s"}
      </span>
      {pageCount > 1 && (
        <span className="flex items-center gap-3">
          {page > 1 && <Link href={href(Math.min(page - 1, pageCount))} className={outlineButton}>Previous</Link>}
          Page {page} of {pageCount}
          {page < pageCount && <Link href={href(page + 1)} className={outlineButton}>Next</Link>}
        </span>
      )}
    </nav>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>
);

const badge = "inline-block px-2 py-0.5 text-xs font-semibold capitalize whitespace-nowrap";

const REVIEW_STYLE: Record<ReviewStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  approved: "bg-green-100 text-green-900",
  rejected: "bg-red-100 text-red-900",
  hidden: "bg-neutral-200 text-neutral-700",
};
const BULK_STYLE: Record<BulkStatus, string> = {
  new: "bg-brand text-white",
  pending: "bg-amber-100 text-amber-900",
  contacted: "bg-sky-100 text-sky-900",
  quoted: "bg-violet-100 text-violet-900",
  confirmed: "bg-green-100 text-green-900",
  rejected: "bg-neutral-200 text-neutral-700",
};

export const ReviewBadge = ({ status }: { status: ReviewStatus }) => <span className={cn(badge, REVIEW_STYLE[status])}>{status}</span>;
export const BulkBadge = ({ status }: { status: BulkStatus }) => <span className={cn(badge, BULK_STYLE[status])}>{status}</span>;

export const Rating = ({ value }: { value: number }) => (
  <span role="img" aria-label={`${value} out of 5 stars`} className="whitespace-nowrap text-amber-500">
    {"★".repeat(value)}
    <span className="text-neutral-300">{"★".repeat(5 - value)}</span>
  </span>
);
