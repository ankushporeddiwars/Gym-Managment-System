/** A member, named the way the API answers. Dates are text such as "2026-12-31T00:00:00". */
export interface IUsers {
    userId: number;
    firstName: string;
    lastName: string;
    height: number;
    weight: number;
    contactNumber: number;
    gender: string;
    address: string;
    city: string;
    email: string;
    // photo: BinaryData;
    dateOfBirth: string;
    startDate: string;
    endDate: string;
    packageId?: number;
    /** Fees still to be paid. */
    remainingAmount?: number;
    /** When they should be paid. */
    remaingAmtPayDate?: string | null;
    /** First and last day of the latest freeze, both included. */
    freezeFrom?: string | null;
    freezeTo?: string | null;
    freezeReason?: string | null;
    cancelledOn?: string | null;
    cancelReason?: string | null;
    /** The member agreed to get messages by WhatsApp or text message. */
    messagesOk?: boolean;
}
