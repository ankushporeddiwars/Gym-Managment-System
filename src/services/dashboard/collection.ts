import { IPayment } from '../../app/dataModels/models/IPayment';
import { dayOf, toDay } from '../members/member-status';
import { addDays, countDays, fromDay } from '../members/membership-dates';

/** One column or slice of a chart. */
export interface ChartItem {
  /** Short text under the column. */
  label: string;
  /** Full text for the tooltip and the table. */
  name: string;
  value: number;
  /** Second line, such as the length of a package. */
  detail?: string;
}

/** Name of a month in the charts, such as "Dec 2026". */
export const monthName = (date: Date): string => `${months[date.getMonth()]} ${date.getFullYear()}`;

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Money received per key. The key is the start of the day text: "2026", "2026-12" or "2026-12-31". */
function sumBy(payments: IPayment[], keyLength: number): Map<string, number> {
  const sums = new Map<string, number>();
  for (const payment of payments) {
    const key = dayOf(payment.date).slice(0, keyLength);
    sums.set(key, (sums.get(key) ?? 0) + payment.amount);
  }
  return sums;
}

/** Every year from the first payment until now, newest first. */
export function paymentYears(payments: IPayment[], now = new Date()): number[] {
  const first = Math.min(now.getFullYear(), ...payments.map(p => Number(dayOf(p.date).slice(0, 4))).filter(year => year > 0));
  return Array.from({ length: now.getFullYear() - first + 1 }, (_, i) => now.getFullYear() - i);
}

export function monthlyCollection(payments: IPayment[], year: number): ChartItem[] {
  const sums = sumBy(payments, 7);
  return months.map((month, i) => ({
    label: month, name: `${month} ${year}`, value: sums.get(`${year}-${String(i + 1).padStart(2, '0')}`) ?? 0,
  }));
}

export function yearlyCollection(payments: IPayment[], now = new Date()): ChartItem[] {
  const sums = sumBy(payments, 4);
  return paymentYears(payments, now).reverse()
    .map(year => ({ label: String(year), name: String(year), value: sums.get(String(year)) ?? 0 }));
}

/** From one day to another, both included ("2026-12-31"): per day up to 31 days, per month when longer. */
export function customCollection(payments: IPayment[], from: string, to: string): ChartItem[] {
  if (!from || !to || from > to) {
    return [];
  }
  const inside = payments.filter(p => dayOf(p.date) >= from && dayOf(p.date) <= to);
  const first = fromDay(from);
  const days = countDays(first, fromDay(to));
  if (days <= 31) {
    const sums = sumBy(inside, 10);
    return Array.from({ length: days }, (_, i) => {
      const date = addDays(first, i);
      const label = `${date.getDate()} ${months[date.getMonth()]}`;
      return { label, name: `${label} ${date.getFullYear()}`, value: sums.get(toDay(date)) ?? 0 };
    });
  }
  const sums = sumBy(inside, 7);
  const items: ChartItem[] = [];
  for (let date = new Date(first.getFullYear(), first.getMonth(), 1); toDay(date) <= to;
    date = new Date(date.getFullYear(), date.getMonth() + 1, 1)) {
    const name = monthName(date);
    items.push({ label: name, name, value: sums.get(toDay(date).slice(0, 7)) ?? 0 });
  }
  return items;
}

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The running month against the month before, for the line under the chart. */
export function monthSoFar(payments: IPayment[], now = new Date()) {
  const before = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const collected = (date: Date) => monthlyCollection(payments, date.getFullYear())[date.getMonth()].value;
  return {
    name: monthNames[now.getMonth()], value: collected(now),
    previousName: monthNames[before.getMonth()], difference: collected(now) - collected(before),
  };
}
