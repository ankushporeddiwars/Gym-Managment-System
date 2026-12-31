import { gymSettings } from '../../config/gym-settings';
import { IClassBooking, IGymClass } from '../../app/dataModels/models/IGymClass';
import { IUsers } from '../../app/dataModels/models/IUser';
import { dayOf, memberStatus } from '../members/member-status';
import { fromDay } from '../members/membership-dates';
import { whatsAppLink } from '../members/whatsapp';

/** How many days ahead members can book, today included. */
export const bookingDays = 28;

export const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** 1 for Monday to 7 for Sunday. */
export const weekDayOf = (date: Date): number => date.getDay() || 7;

const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

type Times = Pick<IGymClass, 'start' | 'minutes'>;

/** When the class ends, as "19:15". */
export function endOf(c: Times): string {
    const end = minutesOf(c.start) + c.minutes;
    return [Math.floor(end / 60), end % 60].map(n => String(n).padStart(2, '0')).join(':');
}

/** True when a class would run past midnight. */
export const endsTomorrow = (c: Times): boolean => minutesOf(c.start) + c.minutes > 24 * 60;

export const overlaps = (a: Times, b: Times): boolean =>
    minutesOf(a.start) < minutesOf(b.start) + b.minutes && minutesOf(b.start) < minutesOf(a.start) + a.minutes;

/** The classes of one day of the week, the earliest first. */
export const classesOf = (classes: IGymClass[], weekDay: number): IGymClass[] =>
    classes.filter(c => c.days.includes(weekDay)).sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));

/** Says which other class needs the same room or trainer at the same time, or nothing. */
export function findClash(classes: IGymClass[], planned: IGymClass): string {
    const same = (a: string, b: string) => !!a.trim() && a.trim().toLowerCase() === b.trim().toLowerCase();
    for (const other of classes) {
        const day = planned.days.find(d => other.days.includes(d));
        if (other.classId === planned.classId || !day || !overlaps(other, planned)) {
            continue;
        }
        const when = `${other.name} on ${weekDays[day - 1]}, ${other.start} to ${endOf(other)}`;
        if (same(other.room, planned.room)) {
            return `${other.room} is taken by ${when}.`;
        }
        if (same(other.trainer, planned.trainer)) {
            return `${other.trainer} already teaches ${when}.`;
        }
    }
    return '';
}

/** Who has a place in a class on one day, and who waits, in the order they booked. */
export function placesOf(bookings: IClassBooking[], c: IGymClass, day: string): { booked: IClassBooking[]; waiting: IClassBooking[] } {
    const all = bookings.filter(b => b.classId === c.classId && dayOf(b.date) === day).sort((a, b) => a.bookingId - b.bookingId);
    return { booked: all.slice(0, c.capacity), waiting: all.slice(c.capacity) };
}

/** What a change of a class does to its bookings, for the question before saving. */
export function changeEffects(before: IGymClass, after: IGymClass, bookings: IClassBooking[]): string[] {
    const own = bookings.filter(b => b.classId === before.classId);
    const kept = own.filter(b => after.days.includes(weekDayOf(fromDay(b.date))));
    const moved = Array.from(new Set(kept.map(b => dayOf(b.date))))
        .reduce((sum, day) => sum + Math.max(0, placesOf(kept, after, day).waiting.length - placesOf(kept, before, day).waiting.length), 0);
    const effects = [];
    if (own.length > kept.length) {
        effects.push(`Bookings that will be removed, because the class is no longer held on that day: ${own.length - kept.length}.`);
    }
    if (moved) {
        effects.push(`Bookings that will move to the waiting list: ${moved}.`);
    }
    if (kept.length && before.start !== after.start) {
        effects.push(`Members do not get a message about the new time. Bookings for this class: ${kept.length}.`);
    }
    return effects;
}

export interface BookingProblem {
    text: string;
    link?: string;
    linkText?: string;
    /** The front desk can book anyway. */
    canIgnore: boolean;
}

/** Why a member cannot simply book a class on this day, or null. */
export function bookingProblem(member: IUsers, c: IGymClass, day: string, classes: IGymClass[], bookings: IClassBooking[]): BookingProblem | null {
    const own = bookings.filter(b => b.userId === member.userId && dayOf(b.date) === day);
    if (own.some(b => b.classId === c.classId)) {
        return { text: `${member.firstName} is already on the list of this class.`, canIgnore: false };
    }
    const other = classes.find(o => own.some(b => b.classId === o.classId) && overlaps(o, c));
    if (other) {
        return { text: `${member.firstName} has booked ${other.name} from ${other.start} to ${endOf(other)} on this day.`, canIgnore: false };
    }
    const shown = (value?: string | null) => dayOf(value).split('-').reverse().join('/');
    const renew = { link: `/main/renewal/${member.userId}`, linkText: 'Renew', canIgnore: true };
    switch (memberStatus(member, fromDay(day))) {
        case 'Expired': return { text: `The membership of ${member.firstName} ends before this class, on ${shown(member.endDate)}.`, ...renew };
        case 'Cancelled': return { text: `The membership of ${member.firstName} is cancelled.`, ...renew };
        case 'Not started': return { text: `The membership of ${member.firstName} starts after this class, on ${shown(member.startDate)}.`, canIgnore: true };
        case 'Frozen': return { text: `The membership of ${member.firstName} is frozen until ${shown(member.freezeTo)}.`, canIgnore: true };
        default: return null;
    }
}

/** A WhatsApp chat that tells a member about the booking. */
export function bookingMessage(member: IUsers, c: IGymClass, day: string, waiting: boolean): string {
    const what = `${c.name} at ${gymSettings.name} on ${day.split('-').reverse().join('/')} at ${c.start}`;
    return whatsAppLink(member, waiting
        ? `Hi ${member.firstName}, you are on the waiting list for ${what}. We will tell you when a place is free.`
        : `Hi ${member.firstName}, you have a place in ${what}. See you there!`);
}
