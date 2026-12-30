export const paymentMethods = ['Cash', 'UPI', 'Card', 'Bank Transfer'] as const;
export type PaymentMethod = typeof paymentMethods[number];

/** One amount received from a member. Dates are text such as "2026-12-31T00:00:00". */
export interface IPayment {
    id: number;
    receiptNo: string;
    date: string;
    userId: number;
    memberName: string;
    /** What it was for: "Registration", "Renewal" or "Pending Fees". */
    purpose: string;
    /** Package at the time of the payment, e.g. "Gym (1 Month)". */
    packageName: string;
    amount: number;
    method: PaymentMethod;
    /** What the member still owed after this payment. */
    balance: number;
    note?: string;
}

/** Sent to the API to collect pending fees. */
export interface ICollectPayment {
    UserId: number;
    Amount: number;
    Method: PaymentMethod;
    Date: Date;
    Note: string;
    /** When the rest will be paid, or null when nothing is left. */
    RemaingAmtPayDate: Date | null;
}
