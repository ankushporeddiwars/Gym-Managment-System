import { PaymentMethod } from './IPayment';

/** What one person was paid for one month. There is one at most for a person and a month. */
export interface ISalary {
    salaryId: number;
    staffId: number;
    staffName: string;
    role: string;
    /** "2026-12" */
    month: string;
    /** The full salary of a month, before anything is taken off. */
    monthly: number;
    /** Days with a shift in this month, and how many of them are not paid. */
    workDays: number;
    cutDays: number;
    /** What the unpaid days take off. */
    cut: number;
    /** Personal training sessions that took place, and what they add. */
    sessions: number;
    sessionAmount: number;
    bonus: number;
    /** Something else taken off, such as an advance. */
    deduction: number;
    /** What was paid. */
    amount: number;
    paidOn: string;
    method: PaymentMethod;
    note: string;
}

/** The API also adds the expense in "Salaries", and refuses a second salary for the same person and month. */
export interface ISaveSalary {
    StaffId: number;
    StaffName: string;
    Role: string;
    Month: string;
    Monthly: number;
    WorkDays: number;
    CutDays: number;
    Cut: number;
    Sessions: number;
    SessionAmount: number;
    Bonus: number;
    Deduction: number;
    Amount: number;
    PaidOn: string;
    Method: PaymentMethod;
    Note: string;
}
