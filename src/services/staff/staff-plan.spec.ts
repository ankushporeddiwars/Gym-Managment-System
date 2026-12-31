import { IShift, IStaff } from '../../app/dataModels/models/IStaff';
import { hasLeft, isOnShift, matchesStaff, shiftClash, shiftsOn, staffInitials, weekHours } from './staff-plan';

const shift = (days: number[], start: string, end: string): IShift => ({ days, start, end });
const staff = (shifts: IShift[], extra: Partial<IStaff> = {}): IStaff => ({
  staffId: 1, name: 'Coach Sam', role: 'Trainer', contactNumber: 9000000101, email: '', address: '', emergencyContact: '',
  joinedOn: '2026-01-01', leftOn: null, salary: null, note: '', shifts, ...extra
});
// 30 December 2026 is a Wednesday
const at = (day: number, hours: number, minutes = 0) => new Date(2026, 11, day, hours, minutes);

describe('staff plan', () => {
  it('adds up the hours of a week, also over midnight', () => {
    expect(weekHours(staff([shift([1, 2, 3], '06:00', '10:00'), shift([6], '22:00', '05:30')]))).toBe(19.5);
  });

  it('gives the shifts of a day in order', () => {
    const s = staff([shift([1, 3], '17:00', '21:00'), shift([3], '06:00', '10:00')]);
    expect(shiftsOn(s, 3).map(x => x.start)).toEqual(['06:00', '17:00']);
    expect(shiftsOn(s, 2)).toEqual([]);
  });

  it('knows who works now', () => {
    const day = staff([shift([3], '09:00', '17:00')]);
    expect(isOnShift(day, at(30, 9))).toBeTrue();
    expect(isOnShift(day, at(30, 17))).toBeFalse();
    const night = staff([shift([3], '22:00', '06:00')]);
    expect(isOnShift(night, at(30, 23))).toBeTrue();
    expect(isOnShift(night, at(31, 5, 59))).toBeTrue();
    expect(isOnShift(night, at(31, 6))).toBeFalse();
    expect(isOnShift({ ...day, leftOn: '2026-12-29' }, at(30, 10))).toBeFalse();
    expect(isOnShift({ ...day, joinedOn: '2026-12-31' }, at(30, 10))).toBeFalse();
  });

  it('counts the last working day as working', () => {
    expect(hasLeft(staff([], { leftOn: '2026-12-30' }), at(30, 12))).toBeFalse();
    expect(hasLeft(staff([], { leftOn: '2026-12-30' }), at(31, 12))).toBeTrue();
  });

  it('finds shifts at the same time', () => {
    expect(shiftClash([shift([1, 2], '06:00', '10:00'), shift([2], '10:00', '12:00')])).toBe('');
    expect(shiftClash([shift([1, 2], '06:00', '10:00'), shift([2], '09:00', '12:00')])).toBe('06:00 – 10:00 and 09:00 – 12:00 overlap on Tuesday.');
    expect(shiftClash([shift([1], '22:00', '06:00'), shift([2], '05:00', '09:00')])).toContain('overlap');
    expect(shiftClash([shift([7], '22:00', '06:00'), shift([1], '05:00', '09:00')])).toContain('overlap');
    expect(shiftClash([shift([1, 2, 3, 4, 5, 6, 7], '22:00', '06:00')])).toBe('');
  });

  it('finds staff, and shortens names', () => {
    expect(matchesStaff(staff([]), 'sam train')).toBeTrue();
    expect(matchesStaff(staff([]), 'sam desk')).toBeFalse();
    expect(staffInitials(' coach sam  smith')).toBe('CS');
  });
});
