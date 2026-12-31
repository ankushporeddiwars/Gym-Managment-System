import { gymSettings } from '../../config/gym-settings';
import { IGymClass } from '../../app/dataModels/models/IGymClass';
import { IPtPlan, IPtSession } from '../../app/dataModels/models/IPtPlan';
import { IUsers } from '../../app/dataModels/models/IUser';
import { endOf, overlaps, weekDayOf } from '../classes/class-plan';
import { dayOf, toDay } from '../members/member-status';
import { fromDay } from '../members/membership-dates';
import { whatsAppLink } from '../members/whatsapp';

export type PlanStatus = 'Active' | 'Almost used up' | 'Used up' | 'Ended';

/** Badge colour of each status. */
export const planBadge: Record<PlanStatus, string> = {
    'Active': 'text-bg-success',
    'Almost used up': 'text-bg-warning',
    'Used up': 'text-bg-secondary',
    'Ended': 'text-bg-danger',
};

export interface SessionCounts {
    used: number;
    planned: number;
    /** Not used yet, planned ones included. */
    left: number;
    /** Neither used nor planned. */
    free: number;
}

export function countSessions(plan: IPtPlan): SessionCounts {
    const planned = plan.sessions.filter(s => s.status === 'Planned').length;
    const used = plan.sessions.length - planned;
    return { used, planned, left: plan.sessionCount - used, free: plan.sessionCount - used - planned };
}

/** "Almost used up" means two sessions or fewer are left: time to talk about new ones. */
export function planStatus(plan: IPtPlan, now = new Date()): PlanStatus {
    const { left } = countSessions(plan);
    if (left <= 0) {
        return 'Used up';
    }
    if (dayOf(plan.endDate) < toDay(now)) {
        return 'Ended';
    }
    return left <= 2 ? 'Almost used up' : 'Active';
}

export const isRunning = (plan: IPtPlan, now = new Date()): boolean => ['Active', 'Almost used up'].includes(planStatus(plan, now));

/** The earliest first. */
export const bySessionTime = (a: IPtSession, b: IPtSession): number =>
    `${dayOf(a.date)} ${a.start}`.localeCompare(`${dayOf(b.date)} ${b.start}`);

export interface SessionRow {
    plan: IPtPlan;
    session: IPtSession;
}

/** Sessions of today, and earlier ones that nobody has marked as done or missed. */
export function dueSessions(plans: IPtPlan[], now = new Date()): SessionRow[] {
    const today = toDay(now);
    return plans.flatMap(plan => plan.sessions.map(session => ({ plan, session })))
        .filter(({ session }) => dayOf(session.date) === today || (session.status === 'Planned' && dayOf(session.date) < today))
        .sort((a, b) => bySessionTime(a.session, b.session));
}

export const nextSession = (plan: IPtPlan): IPtSession | undefined =>
    plan.sessions.filter(s => s.status === 'Planned').sort(bySessionTime)[0];

/** Says what the trainer already does at the time of a session, or nothing. */
export function sessionClash(plans: IPtPlan[], classes: IGymClass[], trainer: string, planned: Pick<IPtSession, 'date' | 'start' | 'minutes'>): string {
    const isTrainer = (name: string) => !!name && name.trim().toLowerCase() === trainer.trim().toLowerCase();
    const day = dayOf(planned.date);
    for (const plan of plans.filter(p => isTrainer(p.trainer))) {
        const other = plan.sessions.find(s => s.status === 'Planned' && dayOf(s.date) === day && overlaps(s, planned));
        if (other) {
            return `${plan.trainer} trains ${plan.memberName} from ${other.start} to ${endOf(other)} on that day.`;
        }
    }
    const taught = classes.find(c => isTrainer(c.trainer) && c.days.includes(weekDayOf(fromDay(day))) && overlaps(c, planned));
    return taught ? `${taught.trainer} teaches ${taught.name} from ${taught.start} to ${endOf(taught)} on that day.` : '';
}

/** A WhatsApp chat that reminds a member of a session. */
export const sessionMessage = (member: IUsers, plan: IPtPlan, session: IPtSession): string => whatsAppLink(member,
    `Hi ${member.firstName}, your personal training with ${plan.trainer} at ${gymSettings.name} is on ${dayOf(session.date).split('-').reverse().join('/')} at ${session.start}. See you there!`);
