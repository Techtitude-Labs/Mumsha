"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SORT_OPTIONS } from "@/lib/constants";

export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <select
      aria-label="Sort by"
      value={value}
      onChange={(event) => {
        const params = new URLSearchParams(searchParams);
        params.set("sort", event.target.value);
        params.delete("page");
        router.push(`${pathname}?${params}`, { scroll: false });
      }}
      className="h-10 max-w-40 rounded border border-input bg-white px-2 text-[13px] sm:max-w-none"
    >
      {SORT_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
