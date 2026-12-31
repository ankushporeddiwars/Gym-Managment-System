import { IPtPlan, SessionStatus } from '../../app/dataModels/models/IPtPlan';
import { IStaff } from '../../app/dataModels/models/IStaff';
import { IStaffLeave, IStaffMark } from '../../app/dataModels/models/IStaffAttendance';
import { cutReasons, salaryCount } from './payroll';

// November 2026 starts on a Sunday and has 21 days from Monday to Friday
const month = new Date(2026, 10, 1);
const now = new Date(2026, 11, 5);
const staff = (extra: Partial<IStaff> = {}): IStaff => ({
  staffId: 1, name: 'Sam', role: 'Trainer', contactNumber: 1, email: '', address: '', emergencyContact: '', joinedOn: '2026-01-01', leftOn: null, salary: 21000, note: '',
  shifts: [{ days: [1, 2, 3, 4, 5], start: '06:00', end: '14:00' }], ...extra
});
const mark = (day: number, status: IStaffMark['status']): IStaffMark =>
  ({ staffId: 1, date: `2026-11-${String(day).padStart(2, '0')}`, status, checkIn: null, checkOut: null });
const leave = (kind: string, from: string, to: string, status: IStaffLeave['status'] = 'Approved'): IStaffLeave =>
  ({ leaveId: 1, staffId: 1, kind, from, to, reason: '', status });
const plan = (trainer: string, sessions: [string, SessionStatus][]) =>
  ({ trainer, sessions: sessions.map(([date, status]) => ({ date, status })) }) as IPtPlan;

describe('payroll', () => {
  it('pays the full salary, also for days nobody marked', () => {
    const count = salaryCount(staff(), month, [], [], [], now);
    expect([count.workDays, count.cutDays, count.notMarked, count.due]).toEqual([21, 0, 21, 21000]);
  });

  it('takes off absent and half days, but only on working days', () => {
    // The 7th is a Saturday
    const marks = [mark(2, 'Absent'), mark(3, 'Half day'), mark(4, 'Present'), mark(7, 'Absent')];
    const count = salaryCount(staff(), month, marks, [], [], now);
    expect([count.cutDays, count.cut, count.due]).toEqual([1.5, 1500, 19500]);
    expect(cutReasons(count)).toBe('1 absent, 1 half day');
  });

  it('takes off unpaid leave only', () => {
    const due = (kind: string, status?: IStaffLeave['status']) =>
      salaryCount(staff(), month, [], [leave(kind, '2026-11-05', '2026-11-09', status)], [], now).due;
    expect(due('Unpaid leave')).toBe(18000);
    expect(due('Unpaid leave', 'Requested')).toBe(21000);
    expect(due('Sick leave')).toBe(21000);
  });

  it('pays a part of the month when somebody joins or leaves', () => {
    expect(salaryCount(staff({ joinedOn: '2026-11-16' }), month, [], [], [], now).due).toBe(11000);
    expect(salaryCount(staff({ leftOn: '2026-11-06' }), month, [], [], [], now).due).toBe(5000);
    expect(salaryCount(staff({ leftOn: '2026-10-06' }), month, [], [], [], now).due).toBe(0);
  });

  it('never pays less than nothing when somebody was always absent', () => {
    const marks = Array.from({ length: 30 }, (_, i) => mark(i + 1, 'Absent'));
    expect(salaryCount(staff(), month, marks, [], [], now).due).toBe(0);
    expect(salaryCount(staff({ shifts: [] }), month, marks, [], [], now).due).toBe(0);
  });

  it('adds the training sessions that took place in this month', () => {
    const plans = [plan(' sam', [['2026-11-03', 'Done'], ['2026-11-30T00:00:00', 'Done'], ['2026-11-04', 'Missed'], ['2026-12-01', 'Done']]), plan('Priya', [['2026-11-03', 'Done']])];
    const count = salaryCount(staff({ sessionPay: 300 }), month, [], [], plans, now);
    expect([count.sessions, count.sessionAmount, count.due]).toEqual([2, 600, 21600]);
    expect(salaryCount(staff(), month, [], [], plans, now).sessionAmount).toBe(0);
  });
});
