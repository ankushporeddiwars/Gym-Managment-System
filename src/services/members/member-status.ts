import { IUsers } from '../../app/dataModels/models/IUser';

export type MemberStatus = 'Active' | 'Expiring soon' | 'Expired' | 'Not started';
export const memberStatuses: MemberStatus[] = ['Active', 'Expiring soon', 'Expired', 'Not started'];

/** Badge colour of each status. */
export const statusBadge: Record<MemberStatus, string> = {
    'Active': 'text-bg-success',
    'Expiring soon': 'text-bg-warning',
    'Expired': 'text-bg-danger',
    'Not started': 'text-bg-secondary',
};

/** A membership with this many days or fewer left counts as "Expiring soon". */
export const expiringDays = 7;

/** The calendar day of an API date, as "2026-12-31". Ignores the time, so time zones cannot move it. */
export const dayOf = (value?: string | null): string => (value ?? '').slice(0, 10);

/** A local date as "2026-12-31". */
export const toDay = (date: Date): string =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function memberStatus(member: IUsers, now = new Date()): MemberStatus {
    const today = toDay(now);
    const soon = toDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + expiringDays));
    const end = dayOf(member.endDate);
    if (end < today) {
        return 'Expired';
    }
    if (dayOf(member.startDate) > today) {
        return 'Not started';
    }
    return end <= soon ? 'Expiring soon' : 'Active';
}

/** True when every word of the text is somewhere in the member's ID, name, phone, email or city. */
export function matchesText(member: IUsers, text: string): boolean {
    const all = [member.userId, member.firstName, member.lastName, member.contactNumber, member.email, member.city]
        .join(' ').toLowerCase();
    return text.toLowerCase().split(/\s+/).every(word => all.includes(word));
}
