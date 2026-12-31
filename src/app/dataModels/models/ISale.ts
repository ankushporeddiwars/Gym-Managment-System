import { PaymentMethod } from './IPayment';

export interface ISaleItem {
    productId: number;
    /** Name and price at the time of the sale. */
    name: string;
    quantity: number;
    price: number;
    /** What the gym paid for one piece, or null when it was not known. */
    cost: number | null;
}

/** One sale at the front desk. */
export interface ISale {
    saleId: number;
    receiptNo: string;
    /** Local time, "2026-12-31T18:05:00" */
    soldAt: string;
    /** The member who bought it, or null for anybody else. */
    userId: number | null;
    memberName: string;
    items: ISaleItem[];
    /** In rupees, taken off the whole sale. */
    discount: number;
    /** What was paid. */
    amount: number;
    method: PaymentMethod;
    /** The money was given back and the pieces are on the shelf again. */
    cancelled: boolean;
}

/** The API takes the pieces off the stock, and refuses a sale of more than there is. */
export interface ISaveSale {
    SoldAt: string;
    UserId: number | null;
    MemberName: string;
    Items: { ProductId: number; Name: string; Quantity: number; Price: number }[];
    Discount: number;
    Amount: number;
    Method: PaymentMethod;
}
