const inrExactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Formats paid-up capital in compact Indian units (Cr / L) for quick scanning.
 */
export function formatCapitalCompact(amountInr: number): string {
  if (amountInr >= 10_000_000) {
    const crores = amountInr / 10_000_000;
    const formatted = crores % 1 === 0 ? crores.toFixed(0) : crores.toFixed(2).replace(/0$/, '');
    return `₹${formatted} Cr`;
  }
  if (amountInr >= 100_000) {
    const lakhs = amountInr / 100_000;
    const formatted = lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(1);
    return `₹${formatted} L`;
  }
  return inrExactFormatter.format(amountInr);
}

/**
 * Formats paid-up capital as an exact Indian Rupee figure (e.g. ₹4,74,00,000).
 */
export function formatCapitalExact(amountInr: number): string {
  return inrExactFormatter.format(amountInr);
}

/**
 * Formats an ISO date string (YYYY-MM-DD) as a readable UTC date (e.g. 04 Oct 1991).
 */
export function formatIncorporationDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return dateFormatter.format(parsed);
}
