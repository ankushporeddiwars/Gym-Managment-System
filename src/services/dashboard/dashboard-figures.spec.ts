import { IPayment } from '../../app/dataModels/models/IPayment';
import { IUsers } from '../../app/dataModels/models/IUser';
import { customCollection, monthlyCollection, monthSoFar, paymentYears, yearlyCollection } from './collection';
import { countByPackage, countByStatus, countByTimeAway, expiringWithin } from './member-figures';
import { drawings, membersPerDrawing } from './scale';

const now = new Date(2026, 5, 10, 15);

describe('collection', () => {
  const payments = [
    { date: '2024-12-31T00:00:00.000Z', amount: 100 },
    { date: '2026-01-31', amount: 200 },
    { date: '2026-02-01T00:00:00', amount: 300 },
    { date: '2026-02-01', amount: 50 },
  ] as IPayment[];

  it('adds up each month of one year', () => {
    const items = monthlyCollection(payments, 2026);
    expect(items.length).toBe(12);
    expect(items.slice(0, 3).map(i => i.value)).toEqual([200, 350, 0]);
  });

  it('shows every year, also one without payments', () => {
    expect(yearlyCollection(payments, now).map(i => [i.name, i.value])).toEqual([['2024', 100], ['2025', 0], ['2026', 550]]);
    expect(paymentYears([], now)).toEqual([2026]);
  });

  it('counts per day in a short period, both ends included', () => {
    expect(customCollection(payments, '2026-01-31', '2026-02-01').map(i => [i.name, i.value]))
      .toEqual([['31 Jan 2026', 200], ['1 Feb 2026', 350]]);
  });

  it('counts per month in a long period, only the chosen days', () => {
    const items = customCollection(payments, '2024-12-31', '2026-01-31');
    expect(items.length).toBe(14);
    expect(items[0]).toEqual({ label: 'Dec 2024', name: 'Dec 2024', value: 100 });
    expect(items[13].value).toBe(200);
  });

  it('compares January with December of the year before', () => {
    expect(monthSoFar(payments, new Date(2025, 0, 5)))
      .toEqual({ name: 'January', value: 0, previousName: 'December', difference: -100 });
  });

  it('is empty without a proper period', () => {
    expect(customCollection(payments, '', '2026-01-01')).toEqual([]);
    expect(customCollection(payments, '2026-01-02', '2026-01-01')).toEqual([]);
  });
});

describe('drawings', () => {
  it('stand for more members in a larger gym', () => {
    expect([0, 60, 61, 300, 301, 5000].map(count => membersPerDrawing(count, 60))).toEqual([1, 1, 2, 5, 10, 100]);
  });

  it('never leave out a small group', () => {
    expect([0, 1, 100].map(count => drawings(count, 50).length)).toEqual([0, 1, 2]);
  });
});

describe('member figures', () => {
  const member = (userId: number, endDate: string, extra: Partial<IUsers> = {}) =>
    ({ userId, startDate: '2025-01-01', endDate, packageId: 1, ...extra }) as IUsers;
  const members = [
    member(1, '2026-12-31', { packageId: 2 }),
    member(2, '2026-06-17'),
    member(3, '2026-06-10'),
    member(4, '2026-06-20', { freezeFrom: '2026-06-01', freezeTo: '2026-06-12' }),
    member(5, '2026-06-09'),
    member(6, '2026-06-10', { cancelledOn: '2026-06-10' }),
    member(7, '2026-06-15', { startDate: '2026-06-11' }),
  ];

  it('counts every status', () => {
    expect(countByStatus(members, now))
      .toEqual({ 'Active': 1, 'Expiring soon': 2, 'Expired': 1, 'Not started': 1, 'Frozen': 1, 'Cancelled': 1 });
  });

  it('lists who expires, the first on top, without members who left or have not started', () => {
    expect(expiringWithin(members, 7, now).map(m => m.userId)).toEqual([3, 2]);
    expect(expiringWithin(members, 15, now).map(m => m.userId)).toEqual([3, 2, 4]);
  });

  it('groups by package and keeps unknown packages', () => {
    const packages = [{ id: 1, package: 'Gym', months: '1 Month' }] as any[];
    expect(countByPackage(members, packages).map(i => [i.name, i.value])).toEqual([['Gym (1 Month)', 6], ['Unknown package', 1]]);
  });

  it('groups by time away at the exact borders', () => {
    const away = ['2026-06-10', '2026-05-11', '2026-05-10', '2026-03-12', '2026-03-11', '2025-01-01'].map((end, i) => member(i, end));
    expect(countByTimeAway(away, now).map(i => i.value)).toEqual([2, 2, 1, 1]);
  });
});
