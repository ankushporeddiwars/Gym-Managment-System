import { IPtPlan } from '../../app/dataModels/models/IPtPlan';
import { IStaff } from '../../app/dataModels/models/IStaff';
import { IStaffLeave, IStaffMark } from '../../app/dataModels/models/IStaffAttendance';
import { weekDayOf } from '../classes/class-plan';
import { toDay } from '../members/member-status';
import { addDays } from '../members/membership-dates';
import { dayState, leaveOn } from './staff-days';
import { isEmployed, shiftsOn } from './staff-plan';

export interface SalaryCount {
    /** Days with a shift in the whole month, also before the person joined or after they left. */
    workDays: number;
    // The working days that are not paid
    notEmployed: number;
    absent: number;
    halfDays: number;
    unpaidLeave: number;
    /** Together, a half day counts as 0.5. */
    cutDays: number;
    /** Past working days that nobody marked. They are paid. */
    notMarked: number;
    monthly: number;
    cut: number;
    sessions: number;
    sessionAmount: number;
    /** monthly - cut + sessionAmount, in whole rupees. */
    due: number;
}

/**
 * The salary of one person for the month of `month`. One working day is worth the monthly salary divided by
 * the working days of that month. Sick, casual and paid leave are paid, and so are days still to come.
 */
export function salaryCount(staff: IStaff, month: Date, marks: IStaffMark[], leaves: IStaffLeave[], plans: IPtPlan[], now = new Date()): SalaryCount {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const own = marks.filter(m => m.staffId === staff.staffId);
    const count = { workDays: 0, notEmployed: 0, absent: 0, halfDays: 0, unpaidLeave: 0, notMarked: 0 };
    for (let date = first; date.getMonth() === first.getMonth(); date = addDays(date, 1)) {
        if (staff.shifts.length && !shiftsOn(staff, weekDayOf(date)).length) {
            continue;
        }
        count.workDays++;
        const day = toDay(date);
        const state = isEmployed(staff, date) ? dayState(staff, day, own, leaves, now) : null;
        count.notEmployed += state === null ? 1 : 0;
        count.absent += state === 'Absent' ? 1 : 0;
        count.halfDays += state === 'Half day' ? 1 : 0;
        count.notMarked += state === 'Not marked' ? 1 : 0;
        count.unpaidLeave += state === 'Leave' && leaveOn(staff.staffId, day, leaves)?.kind === 'Unpaid leave' ? 1 : 0;
    }
    const cutDays = count.notEmployed + count.absent + count.halfDays / 2 + count.unpaidLeave;
    const monthly = staff.salary ?? 0;
    const cut = count.workDays ? Math.round(monthly * cutDays / count.workDays) : 0;
    // Training plans know the trainer by name.
    const name = staff.name.trim().toLowerCase();
    const sessions = plans.filter(p => p.trainer.trim().toLowerCase() === name).flatMap(p => p.sessions)
        .filter(s => s.status === 'Done' && s.date.startsWith(toDay(first).slice(0, 7))).length;
    const sessionAmount = Math.round(sessions * (staff.sessionPay ?? 0));
    return { ...count, cutDays, monthly, cut, sessions, sessionAmount, due: Math.round(monthly - cut + sessionAmount) };
}

/** Why days are not paid, such as "2 absent, 1 half day". */
export function cutReasons(count: SalaryCount): string {
    return [
        count.absent && `${count.absent} absent`,
        count.halfDays && `${count.halfDays} half ${count.halfDays === 1 ? 'day' : 'days'}`,
        count.unpaidLeave && `${count.unpaidLeave} unpaid leave`,
        count.notEmployed && `${count.notEmployed} before joining or after leaving`,
    ].filter(Boolean).join(', ');
}
