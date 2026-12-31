import { gymSettings } from '../../config/gym-settings';
import { IEnquiry } from '../../app/dataModels/models/IEnquiry';
import { dayOf, toDay } from '../members/member-status';
import { addDays } from '../members/membership-dates';
import { whatsAppLink } from '../members/whatsapp';

export type EnquiryStage = 'New' | 'Following up' | 'Trial booked' | 'Joined' | 'Lost';
export const enquiryStages: EnquiryStage[] = ['New', 'Following up', 'Trial booked', 'Joined', 'Lost'];

/** Badge colour of each stage. */
export const stageBadge: Record<EnquiryStage, string> = {
    'New': 'text-bg-info',
    'Following up': 'text-bg-warning',
    'Trial booked': 'text-bg-dark',
    'Joined': 'text-bg-success',
    'Lost': 'text-bg-secondary',
};

export function enquiryStage(enquiry: IEnquiry): EnquiryStage {
    if (enquiry.status !== 'Open') {
        return enquiry.status;
    }
    if (enquiry.nextType === 'Trial') {
        return 'Trial booked';
    }
    return enquiry.followUps.length ? 'Following up' : 'New';
}

/** True when every word of the text is somewhere in the name, phone, email, goal or source. */
export function matchesEnquiry(enquiry: IEnquiry, text: string): boolean {
    const all = [enquiry.firstName, enquiry.lastName, enquiry.contactNumber, enquiry.email, enquiry.goal, enquiry.source]
        .join(' ').toLowerCase();
    return text.trim().toLowerCase().split(/\s+/).every(word => all.includes(word));
}

export interface DueGroup {
    name: 'Overdue' | 'Today' | 'Next 7 days' | 'Later';
    enquiries: IEnquiry[];
}

/** The open enquiries by the day of their next contact, the earliest first. */
export function groupByDue(enquiries: IEnquiry[], now = new Date()): DueGroup[] {
    const today = toDay(now);
    const week = toDay(addDays(now, 7));
    const open = enquiries.filter(e => e.status === 'Open')
        .sort((a, b) => dayOf(a.nextDate).localeCompare(dayOf(b.nextDate)));
    const between = (test: (day: string) => boolean) => open.filter(e => test(dayOf(e.nextDate)));
    return [
        { name: 'Overdue', enquiries: between(day => day < today) },
        { name: 'Today', enquiries: between(day => day === today) },
        { name: 'Next 7 days', enquiries: between(day => day > today && day <= week) },
        { name: 'Later', enquiries: between(day => day > week) },
    ];
}

/** A WhatsApp chat with a greeting that fits the next contact. */
export function enquiryMessage(enquiry: IEnquiry): string {
    const trialDay = enquiry.status === 'Open' && enquiry.nextType === 'Trial'
        ? dayOf(enquiry.nextDate).split('-').reverse().join('/') : '';
    return whatsAppLink(enquiry, trialDay
        ? `Hi ${enquiry.firstName}, your trial visit at ${gymSettings.name} is on ${trialDay}. We look forward to seeing you!`
        : `Hi ${enquiry.firstName}, thank you for your interest in ${gymSettings.name}. Do you have any questions we can help you with?`);
}
