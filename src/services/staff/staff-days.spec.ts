import { IShift, IStaff } from '../../app/dataModels/models/IStaff';
import { IStaffLeave, IStaffMark } from '../../app/dataModels/models/IStaffAttendance';
import { dayState, lateBy, leaveDays, monthRows, workedMinutes } from './staff-days';

const staff = (shifts: IShift[], extra: Partial<IStaff> = {}): IStaff => ({
  staffId: 1, name: 'Sam', role: '', contactNumber: 1, email: '', address: '', emergencyContact: '', joinedOn: '2026-01-01', leftOn: null, salary: null, note: '', shifts, ...extra
});
const split = staff([{ days: [1, 2, 3, 4, 5], start: '06:00', end: '10:00' }, { days: [1, 2, 3, 4, 5], start: '16:00', end: '20:00' }]);
const night = staff([{ days: [1, 2, 3, 4, 5, 6, 7], start: '22:00', end: '06:00' }]);
const mark = (date: string, checkIn: string | null = null, checkOut: string | null = null, status: IStaffMark['status'] = 'Present'): IStaffMark =>
  ({ staffId: 1, date, status, checkIn, checkOut });
const leave = (from: string, to: string, status: IStaffLeave['status'] = 'Approved'): IStaffLeave =>
  ({ leaveId: 1, staffId: 1, kind: 'Sick leave', from, to, reason: '', status });
// 14 December 2026 is a Monday, 16 December a Wednesday
const now = new Date(2026, 11, 16, 12);

describe('staff days', () => {
  it('knows what counts for a day', () => {
    const state = (day: string, marks: IStaffMark[] = [], leaves: IStaffLeave[] = []) => dayState(split, day, marks, leaves, now);
    expect(state('2026-12-14')).toBe('Not marked');
    expect(state('2026-12-13')).toBe('');
    expect(state('2026-12-16')).toBe('');
    expect(state('2026-12-14', [mark('2026-12-14')])).toBe('Present');
    expect(state('2026-12-14', [], [leave('2026-12-10', '2026-12-14')])).toBe('Leave');
    expect(state('2026-12-14', [], [leave('2026-12-10', '2026-12-14', 'Requested')])).toBe('Not marked');
    expect(state('2026-12-14', [mark('2026-12-14')], [leave('2026-12-10', '2026-12-14')])).toBe('Present');
    expect(dayState(split, '2025-12-15', [], [], now)).toBe('');
    expect(dayState(staff([]), '2026-12-14', [], [], now)).toBe('');
  });

  it('counts late only after a few minutes', () => {
    expect(lateBy(split, mark('2026-12-14', '06:10'))).toBe(0);
    expect(lateBy(split, mark('2026-12-14', '06:25'))).toBe(25);
    expect(lateBy(split, mark('2026-12-14', '05:50'))).toBe(0);
    expect(lateBy(split, mark('2026-12-13', '15:00'))).toBe(0);
  });

  it('adds up the time without the break between shifts', () => {
    expect(workedMinutes(split, mark('2026-12-14', '06:00', '20:00'))).toBe(480);
    expect(workedMinutes(split, mark('2026-12-14', '06:00', '10:30'))).toBe(240);
    expect(workedMinutes(split, mark('2026-12-14', '16:00', '20:30'))).toBe(270);
    expect(workedMinutes(night, mark('2026-12-14', '22:00', '06:15'))).toBe(495);
    expect(workedMinutes(split, mark('2026-12-14', '06:00'))).toBe(0);
    expect(workedMinutes(split, mark('2026-12-14', '06:00', '20:00', 'Absent'))).toBe(0);
  });

  it('sums up a month', () => {
    const marks = [mark('2026-12-01', '06:30', '20:00'), mark('2026-12-02', null, null, 'Half day'), mark('2026-12-03', null, null, 'Absent')];
    const former = staff([], { staffId: 2, leftOn: '2026-11-30' });
    const rows = monthRows([split, former], now, marks, [leave('2026-12-04', '2026-12-07')], now);
    expect(rows.length).toBe(1);
    expect(rows[0].days.length).toBe(31);
    // Friday and Monday are leave, 8 to 11, 14 and 15 December were forgotten
    expect(rows[0].count).toEqual({ 'Present': 1, 'Half day': 1, 'Absent': 1, 'Leave': 2, 'Not marked': 6 });
    expect([rows[0].late, rows[0].hours]).toEqual([1, 7.5]);
  });

  it('counts only working days of a leave', () => {
    expect(leaveDays(split, '2026-12-11', '2026-12-14')).toBe(2);
    expect(leaveDays(night, '2026-12-11', '2026-12-14')).toBe(4);
  });
});
