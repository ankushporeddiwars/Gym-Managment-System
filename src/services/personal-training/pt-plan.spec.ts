import { IGymClass } from '../../app/dataModels/models/IGymClass';
import { IPtPlan, IPtSession } from '../../app/dataModels/models/IPtPlan';
import { countSessions, dueSessions, nextSession, planStatus, sessionClash } from './pt-plan';

const now = new Date(2026, 5, 10, 12);
const session = (sessionId: number, date: string, status = 'Planned', start = '18:00') => ({ sessionId, date, start, minutes: 60, status }) as IPtSession;
const plan = (change: Partial<IPtPlan> = {}): IPtPlan =>
  ({ planId: 1, userId: 1, memberName: 'Asha', trainer: 'Sam', goal: '', sessionCount: 5, startDate: '2026-06-01', endDate: '2026-06-30', sessions: [], ...change });

describe('personal training', () => {
  it('counts missed sessions as used', () => {
    expect(countSessions(plan({ sessions: [session(1, '2026-06-01', 'Done'), session(2, '2026-06-02', 'Missed'), session(3, '2026-06-12')] })))
      .toEqual({ used: 2, planned: 1, left: 3, free: 2 });
  });

  it('knows the status of a plan', () => {
    const done = [session(1, '2026-06-01', 'Done')];
    expect(planStatus(plan(), now)).toBe('Active');
    expect(planStatus(plan({ sessionCount: 3, sessions: done }), now)).toBe('Almost used up');
    expect(planStatus(plan({ sessionCount: 1, sessions: done, endDate: '2026-06-01' }), now)).toBe('Used up');
    expect(planStatus(plan({ endDate: '2026-06-09' }), now)).toBe('Ended');
    expect(planStatus(plan({ endDate: '2026-06-10' }), now)).toBe('Active');
  });

  it('lists the sessions of today and the ones nobody has marked', () => {
    const sessions = [session(1, '2026-06-11'), session(2, '2026-06-10', 'Done'), session(3, '2026-06-09'), session(4, '2026-06-08', 'Done')];
    expect(dueSessions([plan({ sessions })], now).map(row => row.session.sessionId)).toEqual([3, 2]);
    expect(nextSession(plan({ sessions }))!.sessionId).toBe(3);
  });

  it('finds what else the trainer does at that time', () => {
    const plans = [plan({ sessions: [session(1, '2026-06-12'), session(2, '2026-06-13', 'Done')] })];
    // 12 June 2026 is a Friday
    const yoga = { name: 'Yoga', trainer: 'Sam', days: [5], start: '07:00', minutes: 60 } as IGymClass;
    const clash = (trainer: string, date: string, start: string) => sessionClash(plans, [yoga], trainer, { date, start, minutes: 60 });
    expect(clash(' sam ', '2026-06-12', '18:30')).toContain('trains Asha from 18:00 to 19:00');
    expect(clash('Sam', '2026-06-12', '07:30')).toContain('teaches Yoga');
    expect(clash('Sam', '2026-06-12', '19:00')).toBe('');
    expect(clash('Sam', '2026-06-13', '18:00')).toBe('');
    expect(clash('Priya', '2026-06-12', '18:00')).toBe('');
  });
});
