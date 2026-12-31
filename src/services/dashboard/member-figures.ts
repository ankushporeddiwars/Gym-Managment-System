import { IPackage } from '../../app/dataModels/models/IPackage';
import { IUsers } from '../../app/dataModels/models/IUser';
import { dayOf, MemberStatus, memberStatus, memberStatuses, toDay } from '../members/member-status';
import { addDays, countDays, fromDay } from '../members/membership-dates';
import { ChartItem } from './collection';

/** Active members can train and are paid up to a later day. "Expiring soon" is still active. */
export const activeStatuses: MemberStatus[] = ['Active', 'Expiring soon'];
/** Inactive members left or did not renew. Frozen and not started members are neither. */
export const inactiveStatuses: MemberStatus[] = ['Expired', 'Cancelled'];

export const withStatus = (members: IUsers[], statuses: MemberStatus[], now = new Date()): IUsers[] =>
  members.filter(m => statuses.includes(memberStatus(m, now)));

export function countByStatus(members: IUsers[], now = new Date()): Record<MemberStatus, number> {
  const counts = Object.fromEntries(memberStatuses.map(status => [status, 0])) as Record<MemberStatus, number>;
  members.forEach(m => counts[memberStatus(m, now)]++);
  return counts;
}

/** Members per package, the largest first. */
export function countByPackage(members: IUsers[], packages: IPackage[]): ChartItem[] {
  const counts = new Map<number, number>();
  members.forEach(m => counts.set(m.packageId, (counts.get(m.packageId) ?? 0) + 1));
  return [...counts].map(([id, value]) => {
    const found = packages.find(p => p.id === id);
    const name = found ? `${found.package} (${found.months})` : 'Unknown package';
    return { label: found?.package ?? name, name, value, detail: found?.months };
  }).sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

/** Days since the last day of the membership. */
export const daysSinceEnd = (member: IUsers, now = new Date()): number => countDays(fromDay(member.endDate), now) - 1;

/** Inactive members by how long ago their membership ended. */
export function countByTimeAway(members: IUsers[], now = new Date()): ChartItem[] {
  const groups = [
    { name: 'Up to 30 days', until: 30 },
    { name: '31 to 90 days', until: 90 },
    { name: '91 to 180 days', until: 180 },
    { name: 'Over 180 days', until: Infinity },
  ];
  const items = groups.map(group => ({ label: group.name, name: group.name, value: 0 }));
  members.forEach(m => items[groups.findIndex(group => daysSinceEnd(m, now) <= group.until)].value++);
  return items;
}

/** Members whose membership ends within this many days, the first to end on top. */
export function expiringWithin(members: IUsers[], days: number, now = new Date()): IUsers[] {
  const last = toDay(addDays(now, days));
  return withStatus(members, ['Active', 'Expiring soon', 'Frozen'], now)
    .filter(m => dayOf(m.endDate) <= last)
    .sort((a, b) => dayOf(a.endDate).localeCompare(dayOf(b.endDate)));
}
