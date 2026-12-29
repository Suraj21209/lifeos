const inrCompact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});
const inrFull = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** Indian grouping (₹1,50,000) by default; compact (₹1.5L) when asked. */
export function money(n: number, opts: { compact?: boolean; currency?: string } = {}): string {
  if (opts.currency && opts.currency !== "INR") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: opts.currency,
      notation: opts.compact ? "compact" : "standard",
      maximumFractionDigits: opts.compact ? 1 : 0,
    }).format(n);
  }
  return (opts.compact ? inrCompact : inrFull).format(n);
}

export const pct = (n: number, digits = 0): string => `${n.toFixed(digits)}%`;
export const clamp = (n: number, lo = 0, hi = 100): number => Math.min(hi, Math.max(lo, n));

export function minutesLabel(mins: number): string {
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}

export const hours = (mins: number, digits = 1): string => `${(mins / 60).toFixed(digits)}h`;
