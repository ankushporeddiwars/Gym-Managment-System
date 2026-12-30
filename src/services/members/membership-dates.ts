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
    ? new Date(currentEnd.getFullYear(), currentEnd.getMonth(), currentEnd.getDate() + 1)
    : today;
}
