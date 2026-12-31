import { gymSettings } from '../../config/gym-settings';
import { IUsers } from '../../app/dataModels/models/IUser';
import { IVisit } from '../../app/dataModels/models/IVisit';
import { dayOf, memberStatus, toDay } from '../members/member-status';
import { countDays, fromDay } from '../members/membership-dates';
import { whatsAppLink } from '../members/whatsapp';

/** A local time as "2026-12-31T18:05:00". */
export const toTime = (date: Date): string =>
    `${toDay(date)}T${[date.getHours(), date.getMinutes(), date.getSeconds()].map(n => String(n).padStart(2, '0')).join(':')}`;

/** "1 h 5 min", or nothing when the member was not checked out. */
export function stayed(visit: IVisit): string {
    if (!visit.checkOut) {
        return '';
    }
    const minutes = Math.max(0, Math.round((Date.parse(visit.checkOut) - Date.parse(visit.checkIn)) / 60_000));
    return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export interface CheckInAdvice {
    /** The membership does not allow a visit today. The front desk can still let them in. */
    blocked: boolean;
    notes: { text: string; link?: string; linkText?: string }[];
}

/** What the front desk should know before a member goes in. */
export function checkInAdvice(member: IUsers, now = new Date()): CheckInAdvice {
    const day = (value?: string | null) => dayOf(value).split('-').reverse().join('/');
    const renew = { link: `/main/renewal/${member.userId}`, linkText: 'Renew' };
    const status = memberStatus(member, now);
    const notes: CheckInAdvice['notes'] = [];
    switch (status) {
        case 'Expired': notes.push({ text: `The membership ended on ${day(member.endDate)}.`, ...renew }); break;
        case 'Cancelled': notes.push({ text: `The membership was cancelled on ${day(member.cancelledOn)}.`, ...renew }); break;
        case 'Not started': notes.push({ text: `The membership starts on ${day(member.startDate)}.` }); break;
        case 'Frozen': notes.push({
            text: `The membership is frozen until ${day(member.freezeTo)}.`,
            link: `/main/membershipChanges/${member.userId}`, linkText: 'Resume it'
        }); break;
        case 'Expiring soon': notes.push({
            text: dayOf(member.endDate) === toDay(now) ? 'Today is the last day of the membership.' : `The membership ends on ${day(member.endDate)}.`, ...renew
        });
    }
    if ((member.remainingAmount ?? 0) > 0) {
        const due = dayOf(member.remaingAmtPayDate);
        notes.push({
            text: `₹${member.remainingAmount!.toLocaleString('en-IN')} is pending${!due ? '' : due < toDay(now) ? `, it was due on ${day(due)}` : `, due on ${day(due)}`}.`,
            link: '/main/pendingFees', linkText: 'Collect'
        });
    }
    return { blocked: !['Active', 'Expiring soon'].includes(status), notes };
}

export interface DayVisits {
    /** "2026-12-31" */
    day: string;
    visits: number;
    /** The day has not come yet. */
    future: boolean;
}

/** Every day of the month with its number of visits. */
export function visitsPerDay(visits: IVisit[], month: Date, now = new Date()): DayVisits[] {
    const counts = new Map<string, number>();
    visits.forEach(v => counts.set(dayOf(v.checkIn), (counts.get(dayOf(v.checkIn)) ?? 0) + 1));
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return Array.from({ length: days }, (_, i) => {
        const day = toDay(new Date(month.getFullYear(), month.getMonth(), i + 1));
        return { day, visits: counts.get(day) ?? 0, future: day > toDay(now) };
    });
}

/** The hour in which most members arrive, as "18:00 – 19:00". */
export function busiestTime(visits: IVisit[]): string {
    const counts = new Array(24).fill(0);
    visits.forEach(v => counts[Number(v.checkIn.slice(11, 13))]++);
    const hour = counts.indexOf(Math.max(...counts));
    return visits.length ? `${String(hour).padStart(2, '0')}:00 – ${String(hour + 1).padStart(2, '0')}:00` : '–';
}

export interface MemberVisits {
    userId: number;
    memberName: string;
    /** Days on which they came. Two visits on one day count once. */
    days: number;
    last: string;
}

/** How often each member came, the most regular first. */
export function visitsPerMember(visits: IVisit[]): MemberVisits[] {
    const members = new Map<number, { memberName: string; days: Set<string>; last: string }>();
    for (const v of visits) {
        const known = members.get(v.userId) ?? { memberName: v.memberName, days: new Set<string>(), last: '' };
        known.days.add(dayOf(v.checkIn));
        known.last = v.checkIn > known.last ? v.checkIn : known.last;
        members.set(v.userId, known);
    }
    return Array.from(members, ([userId, m]) => ({ userId, memberName: m.memberName, days: m.days.size, last: m.last }))
        .sort((a, b) => b.days - a.days || a.memberName.localeCompare(b.memberName));
}

export interface AwayMember {
    member: IUsers;
    /** Last visit, if there is one among the visits given. */
    last: string | null;
    /** Days since the last visit, or since the membership began or a freeze ended. */
    away: number;
}

/** Members who may train but have not come for this many days, the longest away first. */
export function awayMembers(members: IUsers[], visits: IVisit[], days: number, now = new Date()): AwayMember[] {
    const last = new Map(visitsPerMember(visits).map(v => [v.userId, v.last]));
    return members.filter(m => ['Active', 'Expiring soon'].includes(memberStatus(m, now)))
        .map(member => {
            const lastVisit = last.get(member.userId) ?? null;
            const frozenTo = dayOf(member.freezeTo) < toDay(now) ? dayOf(member.freezeTo) : '';
            const since = [dayOf(lastVisit) || dayOf(member.startDate), frozenTo].sort().pop()!;
            return { member, last: lastVisit, away: countDays(fromDay(since), now) - 1 };
        })
        .filter(m => m.away >= days)
        .sort((a, b) => b.away - a.away);
}

/** A WhatsApp chat with a friendly text for somebody who stopped coming. */
export const missYouMessage = (member: IUsers): string => whatsAppLink(member,
    `Hi ${member.firstName}, we have not seen you at ${gymSettings.name} for a while. Is everything all right? We would love to see you back!`);
