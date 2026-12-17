const amount = new Intl.NumberFormat("en-LK", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// The label from Settings. Prices are not converted. One shop, so one value for the whole process.
let currency = "LKR";
export const setCurrency = (label: string) => {
  currency = label;
};

export function lkr(value: number): string {
  // Non-breaking space: the label never wraps away from its number.
  return `${currency}\u00a0${amount.format(value)}`;
}

export function lkrRange(min: number, max: number): string {
  return min === max ? lkr(min) : `${lkr(min)} – ${lkr(max)}`;
}

export function formatDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Colombo",
  }).format(new Date(date));
}

/** Accepts 0771234567, 771234567, +94771234567 and the same with spaces or dashes. */
export function normalizeSriLankanMobile(input: string): string | null {
  const digits = input.replace(/[\s\-()]/g, "");
  const match = /^(?:\+94|0094|94|0)?(7\d{8})$/.exec(digits);
  return match ? `0${match[1]}` : null;
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const whole = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });

/** Compact form without cents, e.g. "LKR 8,400" or "LKR 8,400 – 8,900". */
export const lkrShort = (min: number, max = min) =>
  `${currency}\u00a0${whole.format(min)}${max > min ? `\u00a0– ${whole.format(max)}` : ""}`;
