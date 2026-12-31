/** Sent once, right after something was saved. */
export type EventMessageKind = 'Welcome' | 'Renewed' | 'Payment';
/** Sent on certain days, counted from a date of the member. */
export type DailyMessageKind = 'Birthday' | 'Renewal due' | 'Membership ended' | 'Fees due';
export type RuleKind = EventMessageKind | DailyMessageKind;

export const campaignKinds = ['Offer', 'Event', 'Festival', 'Announcement'] as const;
export type CampaignKind = typeof campaignKinds[number];

/** "Waiting" messages go out by themselves later today. "To send" messages wait for somebody to press send. */
export type MessageStatus = 'To send' | 'Waiting' | 'Sent' | 'Skipped' | 'Failed';

export const channels = ['WhatsApp', 'Text message'] as const;
export type Channel = typeof channels[number];

/** One message to one member. */
export interface IMessage {
    messageId: number;
    /** Says what the message is about, so nobody gets the same one twice. */
    key: string;
    /** "2026-12-31" */
    day: string;
    userId: number;
    memberName: string;
    contactNumber: number;
    kind: RuleKind | CampaignKind;
    channel: Channel;
    text: string;
    status: MessageStatus;
    /** When it was sent or skipped: "2026-12-31T18:05:00" */
    doneAt: string | null;
    /** Why it was not delivered. */
    error?: string | null;
}

/** What is sent by itself, when, and with which words. */
export interface IMessageRule {
    kind: RuleKind;
    isOn: boolean;
    /** Days from the date: -3 is three days before, 0 the day itself. Empty for messages sent right away. */
    days: number[];
    text: string;
}

/** By hand: somebody presses send on the phone. Automatic: the server sends through a WhatsApp Business or SMS account. */
export type SendMode = 'By hand' | 'Automatic';

export interface IMessageSettings {
    mode: SendMode;
    /** For everything that is sent by itself. An offer or event has its own. */
    channel: Channel;
    /** Time of the daily messages: "10:00" */
    sendAt: string;
    rules: IMessageRule[];
}

/** Active: everybody with a running, frozen or booked membership. Inactive: expired or cancelled. */
export const audiences = ['Active members', 'Inactive members'] as const;
export type Audience = typeof audiences[number];

/** An offer, event, festival or announcement for many members. */
export interface ICampaign {
    campaignId: number;
    kind: CampaignKind;
    title: string;
    text: string;
    channel: Channel;
    /** One or both. */
    audiences: Audience[];
    /** "2026-12-31" */
    sendOn: string;
    /** Every year on the same day and month. */
    yearly: boolean;
    isOn: boolean;
}

export interface ISaveMessageSettings {
    Mode: SendMode;
    Channel: Channel;
    SendAt: string;
    Rules: { Kind: RuleKind; IsOn: boolean; Days: number[]; Text: string }[];
}

export interface ISaveCampaign {
    CampaignId: number;
    Kind: CampaignKind;
    Title: string;
    Text: string;
    Channel: Channel;
    Audiences: Audience[];
    SendOn: string;
    Yearly: boolean;
    IsOn: boolean;
}
