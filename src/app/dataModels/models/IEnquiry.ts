export const contactTypes = ['Call', 'WhatsApp', 'Visit', 'Trial'] as const;
export type ContactType = typeof contactTypes[number];

export const goals = ['Lose weight', 'Build muscle', 'Stay fit', 'Group classes', 'Personal training', 'Other'] as const;
export const sources = ['Walk-in', 'Phone call', 'Friend', 'Instagram', 'Facebook', 'Google', 'Website', 'Other'] as const;

export const outcomes = ['Interested', 'Needs time', 'No answer', 'Not interested'] as const;
export type Outcome = typeof outcomes[number];
export const lostReasons = ['Too expensive', 'Too far away', 'Timings do not suit', 'Joined another gym', 'Changed their mind', 'Cannot be reached', 'Other'] as const;

/** Somebody who asked about the gym, as the API returns it. */
export interface IEnquiry {
    enquiryId: number;
    firstName: string;
    lastName: string;
    contactNumber: number;
    email: string;
    gender: string;
    goal: string;
    source: string;
    /** The package they asked about, if they know it already. */
    packageId: number | null;
    note: string;
    /** Day of the enquiry. */
    date: string;
    status: 'Open' | 'Joined' | 'Lost';
    lostReason?: string | null;
    /** The planned contact. Empty once they joined or are lost. */
    nextType: ContactType | null;
    nextDate: string | null;
    /** Contacts so far, the oldest first. */
    followUps: IFollowUp[];
}

export interface IFollowUp {
    date: string;
    type: ContactType;
    outcome: Outcome;
    note: string;
}

/** Sent to the API to add or change an enquiry. */
export interface ISaveEnquiry {
    EnquiryId: number;
    FirstName: string;
    LastName: string;
    ContactNumber: number;
    Email: string;
    Gender: string;
    Goal: string;
    Source: string;
    PackageId: number | null;
    Note: string;
    /** Only for a new enquiry: later the next contact is planned by a follow-up. */
    NextType?: ContactType;
    NextDate?: Date;
}

/** Sent to the API after a contact. "Not interested" closes the enquiry, every other outcome keeps or makes it open. */
export interface ISaveFollowUp {
    EnquiryId: number;
    Date: Date;
    Type: ContactType;
    Outcome: Outcome;
    Note: string;
    NextType: ContactType | null;
    NextDate: Date | null;
    LostReason: string | null;
}
