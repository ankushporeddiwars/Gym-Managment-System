/** The local date of an API date such as "2026-12-31T00:00:00". */
export function fromDay(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const addDays = (date: Date, days: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** Number of days from the first to the last day, both included. */
export const countDays = (first: Date, last: Date): number =>
  Math.round((toDateOnly(last)!.getTime() - toDateOnly(first)!.getTime()) / 86_400_000) + 1;

/** Last day of a membership: 1 Jan + 12 months ends on 31 Dec. */
export function membershipEnd(start: Date, months: number): Date {
  const end = new Date(start.getFullYear(), start.getMonth() + months, start.getDate() - 1);
  // 31 Jan + 1 month: February has no 31st, so end on its last day.
  const lastDay = new Date(start.getFullYear(), start.getMonth() + months + 1, 0);
  return end > lastDay ? lastDay : end;
}

/** Midnight UTC of the chosen day. Local midnight would reach the server as the day before in India. */
export function toDateOnly(date: Date | null): Date | null {
  return date && new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

/** The first day of a renewal: the day after the current membership ends, or today if it already ended. */
export function renewalStart(currentEnd: Date, now = new Date()): Date {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return currentEnd >= today
    ? addDays(currentEnd, 1)
    : today;
}
