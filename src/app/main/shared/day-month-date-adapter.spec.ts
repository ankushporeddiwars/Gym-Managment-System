import { TestBed } from '@angular/core/testing';
import { DateAdapter, MAT_NATIVE_DATE_FORMATS } from '@angular/material/core';
import { dayMonthDates } from './day-month-date-adapter';

describe('DayMonthDateAdapter', () => {
  let adapter: DateAdapter<Date>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [dayMonthDates] });
    adapter = TestBed.inject(DateAdapter);
  });

  it('reads and shows the day first', () => {
    expect(adapter.parse('1/2/2027', null)).toEqual(new Date(2027, 1, 1));
    expect(adapter.format(new Date(2027, 1, 1), MAT_NATIVE_DATE_FORMATS.display.dateInput)).toBe('01/02/2027');
  });

  it('refuses dates that do not exist', () => {
    expect(adapter.isValid(adapter.parse('31/02/2027', null)!)).toBeFalse();
    expect(adapter.isValid(adapter.parse('1/15/2027', null)!)).toBeFalse();
    expect(adapter.parse('', null)).toBeNull();
  });
});
