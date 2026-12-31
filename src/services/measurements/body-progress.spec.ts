import { IMeasurement } from '../../app/dataModels/models/IMeasurement';
import { IUsers } from '../../app/dataModels/models/IUser';
import { bmiOf, isDue, progressMessage, progressRows, seriesOf, signed, ticksFor } from './body-progress';

const measured = (date: string, weight: number, extra: Partial<IMeasurement> = {}) =>
  ({ measurementId: 1, userId: 5, date, weight, bodyFat: null, chest: null, waist: null, hips: null, arm: null, thigh: null, note: '', ...extra });
const member = (userId = 5, endDate = '2999-12-31') =>
  ({ userId, firstName: 'Asha', contactNumber: 9000000001, startDate: '2020-01-01', endDate }) as IUsers;

describe('body progress', () => {
  it('works out the BMI', () => {
    expect(bmiOf(60, 165)).toBe(22);
    expect(bmiOf(60, 0)).toBeNull();
    expect(bmiOf(60, 5.5)).toBeNull();
  });

  it('makes a series of everything that was measured', () => {
    const series = seriesOf([measured('2026-01-01', 70.3), measured('2026-02-01', 68.1, { waist: 80 })], 165);
    expect(series.map(s => s.name)).toEqual(['Weight', 'BMI', 'Waist']);
    expect(series[0].change).toBe(-2.2);
    expect(series[2]).toEqual({ key: 'waist', name: 'Waist', unit: 'cm', points: [{ day: '2026-02-01', value: 80 }], latest: 80, change: null });
    expect(seriesOf([], 165)).toEqual([]);
  });

  it('writes changes with a sign', () => {
    expect([1.5, -3, 0].map(signed)).toEqual(['+1.5', '−3', '0']);
  });

  it('finds round numbers around the values', () => {
    expect(ticksFor([61.2, 68.4])).toEqual([60, 65, 70]);
    expect(ticksFor([70])).toEqual([70, 70.5]);
    for (const values of [[22.1, 22.4], [30, 95.5], [60, 60.9, 58]]) {
      const ticks = ticksFor(values);
      expect(ticks[0]).toBeLessThanOrEqual(Math.min(...values));
      expect(ticks.at(-1)!).toBeGreaterThanOrEqual(Math.max(...values));
      expect(ticks.length).toBeLessThanOrEqual(6);
    }
  });

  it('knows who should be measured', () => {
    const now = new Date(2026, 11, 31);
    const due = (list: IMeasurement[], m = member()) => isDue(progressRows([m], list)[0], now);
    expect(due([])).toBeTrue();
    expect(due([measured('2026-12-01', 60)])).toBeTrue();
    expect(due([measured('2026-12-02', 60)])).toBeFalse();
    expect(due([], member(5, '2026-01-31'))).toBeFalse();
  });

  it('puts the member measured last on top', () => {
    const rows = progressRows([member(1), member(5)], [measured('2026-01-01', 60), measured('2026-02-01', 61)]);
    expect(rows.map(r => [r.member.userId, r.latest?.weight, r.change])).toEqual([[5, 61, 1], [1, undefined, null]]);
  });

  it('writes a message with the numbers', () => {
    const series = seriesOf([measured('2026-01-01', 70), measured('2026-02-01', 68)], 0);
    expect(progressMessage(member(), series)).toContain(encodeURIComponent('- Weight: 68 kg (−2 since the first time)'));
  });
});
