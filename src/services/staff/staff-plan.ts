import { IShift, IStaff } from '../../app/dataModels/models/IStaff';
import { weekDayOf, weekDays } from '../classes/class-plan';
import { toDay } from '../members/member-status';
import { addDays } from '../members/membership-dates';

const day = 24 * 60;
export const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** In minutes. A shift that ends before it starts ends on the next day. */
export const lengthOf = (shift: IShift): number => (minutesOf(shift.end) - minutesOf(shift.start) + day) % day;

export const shiftText = (shift: IShift): string => `${shift.start} – ${shift.end}`;

/** The shifts that start on a day of the week, the earliest first. */
export const shiftsOn = (staff: IStaff, weekDay: number): IShift[] =>
    staff.shifts.filter(s => s.days.includes(weekDay)).sort((a, b) => a.start.localeCompare(b.start));

/** Hours in a week, such as 40 or 37.5. */
export const weekHours = (staff: IStaff): number =>
    Math.round(staff.shifts.reduce((sum, s) => sum + lengthOf(s) * s.days.length, 0) / 6) / 10;

export const hasLeft = (staff: IStaff, now = new Date()): boolean => !!staff.leftOn && staff.leftOn < toDay(now);

/** Works here on this day: started, and did not leave before. */
export const isEmployed = (staff: IStaff, date: Date): boolean => staff.joinedOn <= toDay(date) && !hasLeft(staff, date);

/** True during a shift, also one that started yesterday evening. */
export function isOnShift(staff: IStaff, now = new Date()): boolean {
    const minutes = now.getHours() * 60 + now.getMinutes();
    const covers = (date: Date, at: number) => isEmployed(staff, date)
        && shiftsOn(staff, weekDayOf(date)).some(s => at >= minutesOf(s.start) && at < minutesOf(s.start) + lengthOf(s));
    return covers(now, minutes) || covers(addDays(now, -1), minutes + day);
}

/** Says which two shifts are at the same time, or nothing. */
export function shiftClash(shifts: IShift[]): string {
    const all = shifts.flatMap((shift, i) => shift.days.map(weekDay => {
        const start = (weekDay - 1) * day + minutesOf(shift.start);
        return { i, shift, weekDay, start, end: start + lengthOf(shift) };
    }));
    for (const a of all) {
        // The night from Sunday to Monday runs into the start of the week.
        const other = all.find(b => b !== a && [0, 7 * day].some(week => a.start < b.end + week && b.start + week < a.end));
        if (other) {
            return `${shiftText(a.shift)} and ${shiftText(other.shift)} overlap on ${weekDays[Math.max(a.weekDay, other.weekDay) - 1]}.`;
        }
    }
    return '';
}

/** True when every word is somewhere in the name, role, phone or email. */
export function matchesStaff(staff: IStaff, text: string): boolean {
    const all = [staff.name, staff.role, staff.contactNumber, staff.email].join(' ').toLowerCase();
    return text.trim().toLowerCase().split(/\s+/).every(word => all.includes(word));
}

/** "Coach Sam" → "CS" */
export const staffInitials = (name: string): string => name.trim().split(/\s+/).slice(0, 2).map(word => word[0] ?? '').join('').toUpperCase();
