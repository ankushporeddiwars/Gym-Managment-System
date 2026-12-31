import { gymSettings } from '../../config/gym-settings';
import {
  Audience, CampaignKind, Channel, EventMessageKind, ICampaign, IMessage, IMessageRule, IMessageSettings, ISaveCampaign, ISaveMessageSettings, RuleKind
} from '../../app/dataModels/models/IMessage';
import { IPackage } from '../../app/dataModels/models/IPackage';
import { IPayment } from '../../app/dataModels/models/IPayment';
import { IUsers } from '../../app/dataModels/models/IUser';
import { dayOf, MemberStatus, memberStatus, toDay } from '../members/member-status';
import { addDays, fromDay } from '../members/membership-dates';
import { textMessageLink, whatsAppLink } from '../members/whatsapp';

/** Words in braces that are replaced for every member. */
export type Values = Record<string, string>;

export interface RuleInfo {
  title: string;
  when: string;
  /** Days the user can choose from. */
  days: number[];
  words: string[];
  start: Omit<IMessageRule, 'kind' | 'isOn'>;
}

const membership = ['name', 'gym', 'package', 'start', 'end'];
export const ruleInfos: Record<RuleKind, RuleInfo> = {
  'Welcome': {
    title: 'Welcome and receipt', when: 'Right after a member is registered', days: [], words: [...membership, 'receipt'],
    start: { days: [], text: 'Hi {name}, welcome to {gym}! Your {package} membership runs from {start} to {end}.\n\n{receipt}\n\nSee you at the gym!' }
  },
  'Renewed': {
    title: 'Renewal and receipt', when: 'Right after a membership is renewed', days: [], words: [...membership, 'receipt'],
    start: { days: [], text: 'Hi {name}, thank you for renewing at {gym}. Your {package} membership now runs until {end}.\n\n{receipt}' }
  },
  'Payment': {
    title: 'Receipt for pending fees', when: 'Right after pending fees are paid', days: [], words: ['name', 'gym', 'receipt'],
    start: { days: [], text: 'Hi {name}, we received your payment at {gym}. Thank you!\n\n{receipt}' }
  },
  'Birthday': {
    title: 'Birthday wishes', when: 'On the birthday of current members', days: [], words: ['name', 'gym'],
    start: { days: [0], text: 'Happy birthday, {name}! Everyone at {gym} wishes you a healthy and strong year.' }
  },
  'Renewal due': {
    title: 'Renewal reminder', when: 'Before the membership ends', days: [-15, -7, -3, -1, 0], words: membership,
    start: { days: [-7, -3, 0], text: 'Hi {name}, your {package} membership at {gym} ends on {end}. Renew before then to keep training without a break.' }
  },
  'Membership ended': {
    title: 'Come back message', when: 'After a membership ended without a renewal', days: [1, 7, 30], words: membership,
    start: { days: [7], text: 'Hi {name}, your membership at {gym} ended on {end}. We would love to see you again. Would you like to renew?' }
  },
  'Fees due': {
    title: 'Pending fees reminder', when: 'Around the day the fees are due', days: [-3, -1, 0, 3, 7], words: ['name', 'gym', 'pending', 'due'],
    start: { days: [-1, 3], text: 'Hi {name}, a friendly reminder from {gym}: {pending} of your fees, due on {due}, is still to be paid. You can pay at the front desk. Thank you!' }
  },
};
export const ruleKinds = Object.keys(ruleInfos) as RuleKind[];

/** Everything on, sent by hand. */
export const startSettings = (): IMessageSettings => ({
  mode: 'By hand', channel: 'WhatsApp', sendAt: '10:00', rules: ruleKinds.map(kind => ({ kind, isOn: true, ...ruleInfos[kind].start }))
});

export const campaignWords = ['name', 'gym', 'title'];
/** The words a new offer or event starts with. Only a title has to be added. */
export const campaignTexts: Record<CampaignKind, string> = {
  Offer: 'Hi {name}, {gym} has an offer for you: {title}. Visit the front desk to use it.',
  Event: 'Hi {name}, you are invited to {title} at {gym}. We look forward to seeing you!',
  Festival: 'Hi {name}, {gym} wishes you and your family a happy {title}!',
  Announcement: 'Hi {name}, news from {gym}: {title}.',
};

/** For the preview beside a text. */
export const sampleValues: Values = {
  name: 'Asha', get gym() { return gymSettings.name; }, package: 'Gym (1 Month)', start: '01/01/2027', end: '31/01/2027', pending: '₹500', due: '10/01/2027', title: 'New Year',
  receipt: 'Receipt R-0001\nGym (1 Month)\nPaid: ₹500 by UPI\nStill to pay: ₹500'
};

export const dayName = (days: number): string =>
  days === 0 ? 'On the day' : `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ${days < 0 ? 'before' : 'after'}`;

const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
const shown = (day?: string | null) => dayOf(day).split('-').reverse().join('/');

/** Unknown words stay as they are, so a mistake is easy to see. */
export const fillText = (text: string, values: Values): string =>
  text.replace(/\{([^{}]*)\}/g, (all, word) => values[word.trim().toLowerCase()] ?? all);

/** One special letter such as ₹ makes a text message more than twice as expensive. */
export const textFor = (channel: Channel, text: string): string => channel === 'Text message' ? text.replace(/₹\s*/g, 'Rs ') : text;

/** How many text messages are charged: 160 letters fit in one, or 70 with letters outside the English alphabet. */
export function textMessageParts(text: string): number {
  const plain = /^[\n\r\x20-\x7e]*$/.test(text);
  const [one, more] = plain ? [160, 153] : [70, 67];
  // These take the room of two letters.
  const length = text.length + (plain ? (text.match(/[\^{}\\[\]~|]/g)?.length ?? 0) : 0);
  return length <= one ? 1 : Math.ceil(length / more);
}

/** Opens WhatsApp or the text message app with the message filled in. */
export const messageLink = (message: Pick<IMessage, 'contactNumber' | 'text'>, channel: Channel): string =>
  (channel === 'WhatsApp' ? whatsAppLink : textMessageLink)(message, textFor(channel, message.text));

/** Words in braces that would not be replaced. */
export const unknownWords = (text: string, words: string[]): string[] =>
  [...text.matchAll(/\{([^{}]*)\}/g)].filter(m => !words.includes(m[1].trim().toLowerCase())).map(m => m[0]);

export const canMessage = (member: IUsers): boolean => member.messagesOk === true && !!member.contactNumber;

/** The receipt as lines of a message. */
export function receiptText(member: IUsers, payment: IPayment | null): string {
  const left = `Still to pay: ${rupees(member.remainingAmount ?? 0)}${member.remainingAmount && member.remaingAmtPayDate ? ` by ${shown(member.remaingAmtPayDate)}` : ''}`;
  return payment
    ? [`Receipt ${payment.receiptNo}, ${shown(payment.date)}`, payment.packageName, `Paid: ${rupees(payment.amount)} by ${payment.method}`, left].filter(Boolean).join('\n')
    : left;
}

function valuesOf(member: IUsers, packages: IPackage[]): Values {
  const bought = packages.find(p => p.id === member.packageId);
  return {
    name: member.firstName, gym: gymSettings.name, package: bought ? `${bought.package} (${bought.months})` : 'gym',
    start: shown(member.startDate), end: shown(member.endDate), pending: rupees(member.remainingAmount ?? 0), due: shown(member.remaingAmtPayDate)
  };
}

export type NewMessage = Pick<IMessage, 'key' | 'day' | 'userId' | 'memberName' | 'contactNumber' | 'kind' | 'channel' | 'text'>;
const newMessage = (member: IUsers, day: string, kind: IMessage['kind'], channel: Channel, about: string, text: string): NewMessage => ({
  key: `${about}:${member.userId}:${day}`, day, userId: member.userId,
  memberName: `${member.firstName} ${member.lastName}`, contactNumber: member.contactNumber, kind, channel, text: textFor(channel, text)
});

/** The message after a registration, renewal or payment. Null when it is switched off or the member did not agree. */
export function eventMessage(kind: EventMessageKind, member: IUsers, payment: IPayment | null, packages: IPackage[], settings: IMessageSettings, day: string): NewMessage | null {
  const rule = settings.rules.find(r => r.kind === kind);
  return rule?.isOn && canMessage(member)
    ? newMessage(member, day, kind, settings.channel, `${kind} ${payment?.id ?? 0}`, fillText(rule.text, { ...valuesOf(member, packages), receipt: receiptText(member, payment) }))
    : null;
}

/** Born on 29 February: on the 28th in other years. */
export function hasBirthday(member: Pick<IUsers, 'dateOfBirth'>, day: string): boolean {
  const born = dayOf(member.dateOfBirth).slice(5);
  const leapYear = new Date(Number(day.slice(0, 4)), 1, 29).getMonth() === 1;
  return !!born && (born === '02-29' && !leapYear ? '02-28' : born) === day.slice(5);
}

const current: MemberStatus[] = ['Active', 'Expiring soon', 'Frozen', 'Not started'];
const statusesOf: Record<Audience, MemberStatus[]> = {
  'Active members': current,
  'Inactive members': ['Expired', 'Cancelled'],
};
export const inAudience = (members: IUsers[], audiences: Audience[], now = new Date()): IUsers[] =>
  members.filter(m => audiences.some(audience => statusesOf[audience].includes(memberStatus(m, now))));

export const audienceName = (audiences: Audience[]): string => audiences.length > 1 ? 'All members' : audiences[0];

/** The next birthdays of current members, today included. */
export function nextBirthdays(members: IUsers[], days: number, now = new Date()): { member: IUsers; day: string }[] {
  const mine = inAudience(members, ['Active members'], now);
  return Array.from({ length: days + 1 }, (_, i) => toDay(addDays(now, i)))
    .flatMap(day => mine.filter(m => hasBirthday(m, day)).map(member => ({ member, day })));
}

export const isCampaignDay = (campaign: Pick<ICampaign, 'sendOn' | 'yearly'>, day: string): boolean =>
  campaign.yearly ? campaign.sendOn.slice(5) === day.slice(5) : campaign.sendOn === day;

/** The next day it goes out, or null when that is over. */
export function nextDay(campaign: Pick<ICampaign, 'sendOn' | 'yearly'>, today: string): string | null {
  if (!campaign.yearly) {
    return campaign.sendOn >= today ? campaign.sendOn : null;
  }
  const year = Number(today.slice(0, 4));
  return `${campaign.sendOn.slice(5) >= today.slice(5) ? year : year + 1}${campaign.sendOn.slice(4)}`;
}

/** Everything that should go out on a day, for members who agreed. */
export function dueMessages(members: IUsers[], packages: IPackage[], settings: IMessageSettings, campaigns: ICampaign[], day: string): NewMessage[] {
  const now = fromDay(day);
  const reachable = members.filter(canMessage);
  const hits = (date: string | null | undefined, days: number[]) => !!date && days.some(d => toDay(addDays(fromDay(date), d)) === day);
  const isDue: Partial<Record<RuleKind, (m: IUsers, rule: IMessageRule) => boolean>> = {
    'Birthday': m => current.includes(memberStatus(m, now)) && hasBirthday(m, day),
    'Renewal due': (m, rule) => !m.cancelledOn && hits(m.endDate, rule.days),
    'Membership ended': (m, rule) => !m.cancelledOn && hits(m.endDate, rule.days),
    'Fees due': (m, rule) => !m.cancelledOn && (m.remainingAmount ?? 0) > 0 && hits(m.remaingAmtPayDate, rule.days),
  };
  return [
    ...settings.rules.filter(rule => rule.isOn).flatMap(rule => reachable
      .filter(m => isDue[rule.kind]?.(m, rule))
      .map(m => newMessage(m, day, rule.kind, settings.channel, rule.kind, fillText(rule.text, valuesOf(m, packages))))),
    ...campaigns.filter(c => c.isOn && isCampaignDay(c, day)).flatMap(c => inAudience(reachable, c.audiences, now)
      .map(m => newMessage(m, day, c.kind, c.channel, `Campaign ${c.campaignId}`, fillText(c.text, { ...valuesOf(m, packages), title: c.title })))),
  ];
}

export const isOpen = (message: Pick<IMessage, 'status'>): boolean => message.status === 'To send' || message.status === 'Waiting';
const isEvent = (message: Pick<IMessage, 'kind'>) => ['Welcome', 'Renewed', 'Payment'].includes(message.kind);

/**
 * The work of the server, run for the sample data: adds what is due today and takes away what is not needed any more,
 * such as a fees reminder after the member paid. `now` is a local time: "2026-12-31T18:05:00".
 */
export function updateMessages(list: IMessage[], settings: IMessageSettings, now: string, due: (day: string) => NewMessage[]): IMessage[] {
  const today = now.slice(0, 10);
  const kept = list.filter(m => !isOpen(m) || isEvent(m));
  const keys = new Set(kept.map(m => m.key));
  const days = new Set([today, ...list.filter(isOpen).map(m => m.day)]);
  let nextId = Math.max(0, ...list.map(m => m.messageId)) + 1;
  const added = [...days].flatMap(due).filter(m => !keys.has(m.key)).map((m): IMessage => ({
    ...m, messageId: list.find(old => old.key === m.key)?.messageId ?? nextId++, status: 'To send', doneAt: null
  }));
  return [...kept, ...added].map(m => {
    if (!isOpen(m)) {
      return m;
    }
    // Older ones stay for somebody to look at: a birthday wish of last week should not go out by itself.
    if (settings.mode === 'By hand' || m.day !== today) {
      return { ...m, status: 'To send' };
    }
    return isEvent(m) || now.slice(11, 16) >= settings.sendAt ? { ...m, status: 'Sent', doneAt: now } : { ...m, status: 'Waiting' };
  });
}

export const toSaveSettings = (settings: IMessageSettings): ISaveMessageSettings => ({
  Mode: settings.mode, Channel: settings.channel, SendAt: settings.sendAt,
  Rules: settings.rules.map(r => ({ Kind: r.kind, IsOn: r.isOn, Days: r.days, Text: r.text }))
});

export const toSaveCampaign = (c: ICampaign): ISaveCampaign => ({
  CampaignId: c.campaignId, Kind: c.kind, Title: c.title, Text: c.text, Channel: c.channel, Audiences: c.audiences, SendOn: c.sendOn, Yearly: c.yearly, IsOn: c.isOn
});
