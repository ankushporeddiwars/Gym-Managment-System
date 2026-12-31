import { addDays, countDays, fromDay, membershipEnd, renewalStart } from './membership-dates';

describe('membershipEnd', () => {
  const end = (y: number, m: number, d: number, months: number) => membershipEnd(new Date(y, m - 1, d), months).toDateString();

  it('ends the day before the same date', () => {
    expect(end(2026, 1, 1, 12)).toBe(new Date(2026, 11, 31).toDateString());
    expect(end(2026, 11, 15, 3)).toBe(new Date(2027, 1, 14).toDateString());
  });

  it('stays inside a shorter month', () => {
    expect(end(2026, 1, 31, 1)).toBe(new Date(2026, 1, 28).toDateString());
  });
});

describe('renewalStart', () => {
  const now = new Date(2026, 5, 10, 18);

  it('continues the day after a running membership', () => {
    expect(renewalStart(new Date(2026, 5, 30), now)).toEqual(new Date(2026, 6, 1));
    expect(renewalStart(new Date(2026, 5, 10), now)).toEqual(new Date(2026, 5, 11));
  });

  it('starts today when the membership has ended', () => {
    expect(renewalStart(new Date(2026, 5, 9), now)).toEqual(new Date(2026, 5, 10));
  });
});

describe('day helpers', () => {
  it('reads the calendar day, whatever the time', () => {
    expect(fromDay('2026-12-31T00:00:00.000Z')).toEqual(new Date(2026, 11, 31));
  });

  it('counts both ends and crosses months', () => {
    expect(countDays(new Date(2026, 1, 27), new Date(2026, 2, 1))).toBe(3);
    expect(addDays(new Date(2026, 1, 27), 2)).toEqual(new Date(2026, 2, 1));
  });
});
