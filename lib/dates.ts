// Dates are YYYY-MM-DD strings everywhere, in Taiwan time like the server.

export const MAX_LOAN_DAYS = 14;
export const MAX_DAYS_AHEAD = 90;

export const today = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * 86400_000).toISOString().slice(0, 10);

export const dayCount = (start: string, end: string) =>
  Math.round((Date.parse(end) - Date.parse(start)) / 86400_000) + 1;

export const isDate = (value: string | null): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", ...options });

export const shortDate = (date: string) => format(date, { month: "short", day: "numeric" });
export const longDate = (date: string) =>
  format(date, { weekday: "long", month: "long", day: "numeric" });

export const dateRange = (start: string, end: string) =>
  start === end ? shortDate(start) : `${shortDate(start)} – ${shortDate(end)}`;
