import { IStaff } from '../../app/dataModels/models/IStaff';
import { IStaffLeave, IStaffMark, MarkStatus } from '../../app/dataModels/models/IStaffAttendance';
import { weekDayOf } from '../classes/class-plan';
import { toDay } from '../members/member-status';
import { addDays, fromDay } from '../members/membership-dates';
import { isEmployed, lengthOf, minutesOf, shiftsOn } from './staff-plan';

/** This many minutes after the start of the shift still count as on time. */
export const lateAfter = 10;

const wholeDay = 24 * 60;

/** Has a shift on this day. Who has no fixed shifts at all may work on any day. */
export const worksOn = (staff: IStaff, date: Date): boolean =>
    isEmployed(staff, date) && (!staff.shifts.length || shiftsOn(staff, weekDayOf(date)).length > 0);

export const leaveOn = (staffId: number, day: string, leaves: IStaffLeave[]): IStaffLeave | undefined =>
    leaves.find(l => l.staffId === staffId && l.status === 'Approved' && l.from <= day && l.to >= day);

export type DayState = MarkStatus | 'Leave' | 'Not marked' | '';

/** What counts for a day. A mark is stronger than a leave, because the person came after all. "" is a day off or still to come. */
export function dayState(staff: IStaff, day: string, marks: IStaffMark[], leaves: IStaffLeave[], now = new Date()): DayState {
    const mark = marks.find(m => m.staffId === staff.staffId && m.date === day);
    if (mark) {
        return mark.status;
    }
    if (!worksOn(staff, fromDay(day))) {
        return '';
    }
    return leaveOn(staff.staffId, day, leaves) ? 'Leave' : day < toDay(now) && staff.shifts.length ? 'Not marked' : '';
}

/** Minutes after the start of the first shift, or 0 when that is on time. */
export function lateBy(staff: IStaff, mark: IStaffMark): number {
    const first = shiftsOn(staff, weekDayOf(fromDay(mark.date)))[0];
    const late = first && mark.checkIn ? minutesOf(mark.checkIn) - minutesOf(first.start) : 0;
    return late > lateAfter ? late : 0;
}

/** From coming to going, without the break between two shifts. 0 while one of the times is missing. */
export function workedMinutes(staff: IStaff, mark: IStaffMark): number {
    if (mark.status === 'Absent' || !mark.checkIn || !mark.checkOut) {
        return 0;
    }
    const start = minutesOf(mark.checkIn);
    const end = minutesOf(mark.checkOut) + (mark.checkOut <= mark.checkIn ? wholeDay : 0);
    const shifts = shiftsOn(staff, weekDayOf(fromDay(mark.date)));
    const breaks = shifts.slice(1).reduce((sum, next, i) => {
        const from = Math.max(start, minutesOf(shifts[i].start) + lengthOf(shifts[i]));
        return sum + Math.max(0, Math.min(end, minutesOf(next.start)) - from);
    }, 0);
    return end - start - breaks;
}

export interface MonthRow {
    staff: IStaff;
    days: { day: string; state: DayState }[];
    count: Record<Exclude<DayState, ''>, number>;
    late: number;
    /** Rounded to one decimal. */
    hours: number;
}

/** One row for everybody who worked here in the month. `month` is any day of it. */
export function monthRows(staff: IStaff[], month: Date, marks: IStaffMark[], leaves: IStaffLeave[], now = new Date()): MonthRow[] {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const dates = Array.from({ length }, (_, i) => addDays(first, i));
    return staff.filter(s => dates.some(date => isEmployed(s, date))).map(s => {
        const own = marks.filter(m => m.staffId === s.staffId);
        const days = dates.map(date => ({ day: toDay(date), state: dayState(s, toDay(date), own, leaves, now) }));
        const count = { 'Present': 0, 'Half day': 0, 'Absent': 0, 'Leave': 0, 'Not marked': 0 };
        days.forEach(({ state }) => state && count[state]++);
        return {
            staff: s, days, count, late: own.filter(m => lateBy(s, m)).length,
            hours: Math.round(own.reduce((sum, m) => sum + workedMinutes(s, m), 0) / 6) / 10
        };
    });
}

/** The days of a leave on which the person would have worked. */
export function leaveDays(staff: IStaff, from: string, to: string): number {
    let days = 0;
    for (let date = fromDay(from); toDay(date) <= to; date = addDays(date, 1)) {
        days += worksOn(staff, date) ? 1 : 0;
    }
    return days;
}
