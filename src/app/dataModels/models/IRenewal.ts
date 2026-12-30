import { PaymentMethod } from './IPayment';

/** Sent to the API to renew a membership. */
export interface IRenewal {
    UserId: number;
    PackageId: number;
    StartDate: Date;
    EndDate: Date;
    /** Price of the new membership. */
    Fees: number;
    /** Paid now, for the new membership and older pending fees together. */
    PaidAmount: number;
    /** Everything still to be paid afterwards, older pending fees included. */
    RemainingAmount: number;
    RemaingAmtPayDate: Date | null;
    PaymentMethod: PaymentMethod;
}
