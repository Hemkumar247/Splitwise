import { format, formatDistanceToNowStrict, isValid, parseISO } from "date-fns";

export function formatCurrency(
  amount: number,
  currencyCode = "USD",
  locale = "en-US",
) {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}

export function formatRelativeTime(value: string) {
  const date = parseISO(value);
  if (!isValid(date)) {
    return "just now";
  }

  return `${formatDistanceToNowStrict(date, { addSuffix: false })} ago`;
}

export function formatCalendarDate(value: string) {
  const date = parseISO(value);
  if (!isValid(date)) {
    return value;
  }

  return format(date, "MMM d, yyyy");
}

export function formatInputDate(value: string) {
  const date = parseISO(value);
  if (!isValid(date)) {
    return new Date().toISOString().slice(0, 10);
  }

  return format(date, "yyyy-MM-dd");
}
