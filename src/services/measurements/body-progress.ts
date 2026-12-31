import { gymSettings } from '../../config/gym-settings';
import { IMeasurement, measures } from '../../app/dataModels/models/IMeasurement';
import { IUsers } from '../../app/dataModels/models/IUser';
import { memberStatus, toDay } from '../members/member-status';
import { addDays } from '../members/membership-dates';
import { whatsAppLink } from '../members/whatsapp';

/** Members should be measured again after this many days. */
export const measureEvery = 30;

export interface Point {
    /** "2026-12-31" */
    day: string;
    value: number;
}

/** One kind of measurement over time, the oldest first. Never empty. */
export interface Series {
    key: string;
    name: string;
    unit: string;
    points: Point[];
    latest: number;
    /** Since the first time, or null when it was measured only once. */
    change: number | null;
}

const round = (value: number): number => Math.round(value * 10) / 10;

/** Body mass index, or null without a believable height in cm. */
export const bmiOf = (weight: number, height: number): number | null =>
    height >= 100 && height <= 250 ? round(weight / (height / 100) ** 2) : null;

/** "+1.5", "−3" or "0" */
export const signed = (value: number): string => value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0';

/** Everything that was measured at least once. The BMI comes right after the weight. */
export function seriesOf(list: IMeasurement[], height: number): Series[] {
    const make = (key: string, name: string, unit: string, valueOf: (m: IMeasurement) => number | null): Series => {
        const points = list.flatMap(m => {
            const value = valueOf(m);
            return value ? [{ day: m.date, value }] : [];
        });
        const latest = points.at(-1)?.value ?? 0;
        return { key, name, unit, points, latest, change: points.length > 1 ? round(latest - points[0].value) : null };
    };
    const [weight, ...rest] = measures.map(({ key, name, unit }) => make(key, name, unit, m => m[key]));
    return [weight, make('bmi', 'BMI', '', m => bmiOf(m.weight, height)), ...rest].filter(s => s.points.length);
}

/** Round numbers for the axis around the values, the lowest first. */
export function ticksFor(values: number[]): number[] {
    const [min, max] = [Math.min(...values), Math.max(...values)];
    const rough = Math.max(max - min, 1) / 3;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 5, 10].map(n => n * power).find(n => n >= rough)!;
    const first = Math.floor(min / step);
    const last = Math.max(Math.ceil(max / step), first + 1);
    return Array.from({ length: last - first + 1 }, (_, i) => round((first + i) * step));
}

export interface ProgressRow {
    member: IUsers;
    latest?: IMeasurement;
    /** Of the weight since the first time, or null. */
    change: number | null;
}

/** One row for every member, the one measured last on top. */
export function progressRows(members: IUsers[], list: IMeasurement[]): ProgressRow[] {
    return members.map(member => {
        const own = list.filter(m => m.userId === member.userId);
        return { member, latest: own.at(-1), change: seriesOf(own, 0)[0]?.change ?? null };
    }).sort((a, b) => (b.latest?.date ?? '').localeCompare(a.latest?.date ?? ''));
}

/** True for a member who trains now and was never measured, or not for a while. */
export const isDue = ({ member, latest }: ProgressRow, now = new Date()): boolean =>
    ['Active', 'Expiring soon'].includes(memberStatus(member, now)) && (latest?.date ?? '') <= toDay(addDays(now, -measureEvery));

/** A WhatsApp chat with the newest numbers and what changed. */
export const progressMessage = (member: IUsers, series: Series[]): string => whatsAppLink(member, [
    `Hi ${member.firstName}, here is your progress at ${gymSettings.name}:`, '',
    ...series.map(s => `- ${s.name}: ${s.latest}${s.unit && ` ${s.unit}`}${s.change === null ? '' : ` (${signed(s.change)} since the first time)`}`),
].join('\n'));
