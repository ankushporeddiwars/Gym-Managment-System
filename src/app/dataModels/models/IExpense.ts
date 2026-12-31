import { PaymentMethod } from './IPayment';

export const expenseCategories = [
    'Rent', 'Electricity and water', 'Internet and phone', 'Salaries', 'Equipment', 'Repairs', 'Cleaning', 'Marketing', 'Taxes and fees', 'Products for sale', 'Other'
];

/** One amount the gym paid. */
export interface IExpense {
    expenseId: number;
    /** "2026-12-31" */
    date: string;
    category: string;
    amount: number;
    /** The shop, company or person. */
    paidTo: string;
    method: PaymentMethod;
    billNo: string;
    note: string;
    /** Set when the expense is a salary paid in Payroll. Only Payroll can change it. */
    salaryId?: number | null;
}

export interface ISaveExpense {
    ExpenseId: number;
    Date: string;
    Category: string;
    Amount: number;
    PaidTo: string;
    Method: PaymentMethod;
    BillNo: string;
    Note: string;
}
