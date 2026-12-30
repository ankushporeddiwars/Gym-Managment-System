import { Injectable, Provider } from '@angular/core';
import { DateAdapter, MAT_DATE_LOCALE, NativeDateAdapter } from '@angular/material/core';

/** Reads typed dates as day/month/year. The built-in adapter would read 1/2/2027 as 2 January. */
@Injectable()
export class DayMonthDateAdapter extends NativeDateAdapter {
  override parse(value: unknown): Date | null {
    const text = String(value ?? '').trim();
    if (!text) {
      return null;
    }
    const parts = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
    if (!parts) {
      return this.invalid();
    }
    const [day, month, year] = parts.slice(1).map(Number);
    const date = new Date(year, month - 1, day);
    // 31/02/2027 would roll over into March.
    return date.getMonth() === month - 1 && date.getDate() === day ? date : this.invalid();
  }
}

/** Add to a component's `providers` so its date pickers use dd/mm/yyyy. */
export const dayMonthDates: Provider[] = [
  { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },
  { provide: DateAdapter, useClass: DayMonthDateAdapter },
];
