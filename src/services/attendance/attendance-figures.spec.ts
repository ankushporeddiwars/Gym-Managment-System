import { IUsers } from '../../app/dataModels/models/IUser';
import { IVisit } from '../../app/dataModels/models/IVisit';
import { awayMembers, busiestTime, checkInAdvice, stayed, toTime, visitsPerDay, visitsPerMember } from './attendance-figures';

const now = new Date(2026, 5, 10, 23, 30);
const visit = (userId: number, checkIn: string, checkOut?: string) => ({ visitId: 0, userId, memberName: `M${userId}`, checkIn, checkOut }) as IVisit;
const member = (extra: Partial<IUsers>) => ({ userId: 1, startDate: '2026-01-01', endDate: '2026-12-31', ...extra }) as IUsers;

describe('attendance figures', () => {
  it('writes the local time', () => {
    expect(toTime(new Date(2026, 0, 2, 3, 4, 5))).toBe('2026-01-02T03:04:05');
  });

  it('tells how long a visit took', () => {
    expect(stayed(visit(1, '2026-06-01T18:00:00', '2026-06-01T18:45:00'))).toBe('45 min');
    expect(stayed(visit(1, '2026-06-01T18:00:00', '2026-06-01T19:05:00'))).toBe('1 h 5 min');
    expect(stayed(visit(1, '2026-06-01T18:00:00'))).toBe('');
  });

  it('counts the visits of each day of the month', () => {
    const days = visitsPerDay([visit(1, '2026-06-01T07:00:00'), visit(2, '2026-06-01T23:59:00')], new Date(2026, 5, 1), now);
    expect(days.length).toBe(30);
    expect(days[0]).toEqual({ day: '2026-06-01', visits: 2, future: false });
    expect(days[9].future).toBeFalse();
    expect(days[10].future).toBeTrue();
  });

  it('finds the busiest hour', () => {
    expect(busiestTime([visit(1, '2026-06-01T07:00:00'), visit(1, '2026-06-02T18:10:00'), visit(2, '2026-06-01T18:59:00')])).toBe('18:00 – 19:00');
    expect(busiestTime([])).toBe('–');
  });

  it('counts two visits on one day once', () => {
    const list = visitsPerMember([visit(1, '2026-06-01T07:00:00'), visit(1, '2026-06-01T18:00:00'), visit(2, '2026-06-01T07:00:00'), visit(2, '2026-06-03T07:00:00')]);
    expect(list.map(m => [m.userId, m.days, m.last])).toEqual([[2, 2, '2026-06-03T07:00:00'], [1, 1, '2026-06-01T18:00:00']]);
  });
});

describe('checkInAdvice', () => {
  const advice = (extra: Partial<IUsers>) => checkInAdvice(member(extra), now);

  it('has nothing to say about a paid, running membership', () => {
    expect(advice({ remainingAmount: 0 })).toEqual({ blocked: false, notes: [] });
  });

  it('blocks memberships that do not allow a visit today', () => {
    expect(advice({ endDate: '2026-06-09' }).blocked).toBeTrue();
    expect(advice({ startDate: '2026-06-11' }).blocked).toBeTrue();
    expect(advice({ cancelledOn: '2026-06-01' }).notes[0].text).toContain('01/06/2026');
    expect(advice({ freezeFrom: '2026-06-01', freezeTo: '2026-06-20' }).notes[0].text).toContain('frozen until 20/06/2026');
  });

  it('warns without blocking', () => {
    const last = advice({ endDate: '2026-06-10', remainingAmount: 1500, remaingAmtPayDate: '2026-06-01' });
    expect(last.blocked).toBeFalse();
    expect(last.notes.map(n => n.text)).toEqual(['Today is the last day of the membership.', '₹1,500 is pending, it was due on 01/06/2026.']);
  });
});

describe('awayMembers', () => {
  const away = (extra: Partial<IUsers>, visits: IVisit[] = []) => awayMembers([member(extra)], visits, 7, now);

  it('counts from the last visit', () => {
    expect(away({}, [visit(1, '2026-06-03T07:00:00')])[0].away).toBe(7);
    expect(away({}, [visit(1, '2026-06-04T07:00:00')])).toEqual([]);
  });

  it('counts from the start of a new membership and from the end of a freeze', () => {
    expect(away({ startDate: '2026-06-05' })).toEqual([]);
    expect(away({ freezeFrom: '2026-05-01', freezeTo: '2026-06-08' })).toEqual([]);
    expect(away({ startDate: '2026-06-01' })[0]).toEqual(jasmine.objectContaining({ last: null, away: 9 }));
  });

  it('leaves out members who may not train', () => {
    expect(away({ endDate: '2026-06-01' })).toEqual([]);
    expect(away({ freezeFrom: '2026-06-01', freezeTo: '2026-06-20' })).toEqual([]);
  });
});
