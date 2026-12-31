import { PaymentMethod } from './IPayment';

export const productCategories = ['Protein and supplements', 'Drinks', 'Snacks', 'Clothing', 'Accessories', 'Other'];

/** Something the gym sells at the front desk. */
export interface IProduct {
    productId: number;
    name: string;
    category: string;
    /** Barcode or a number of your own, or "". */
    code: string;
    /** What a member pays for one piece. */
    price: number;
    /** What the gym paid for one piece the last time, or null when it is not known. */
    cost: number | null;
    /** Pieces on the shelf. Only changes with a stock change. */
    stock: number;
    /** A warning appears when no more than this is left. */
    lowStock: number;
    /** The earliest expiry date on the shelf, "2026-12-31", or null. */
    expiresOn: string | null;
    /** False when it is not sold any more. */
    active: boolean;
}

export interface ISaveProduct {
    ProductId: number;
    Name: string;
    Category: string;
    Code: string;
    Price: number;
    Cost: number | null;
    LowStock: number;
    ExpiresOn: string | null;
    Active: boolean;
    /** Pieces there already. Only used for a new product, later the stock changes with ISaveStockChange. */
    OpeningStock: number;
}

/** What can be entered by hand. */
export const stockKinds = ['Received', 'Damaged or lost', 'Used in the gym', 'Counted'] as const;
export type StockKind = typeof stockKinds[number];

export interface IStockChange {
    changeId: number;
    productId: number;
    /** "2026-12-31" */
    date: string;
    /** One of stockKinds, "Opening stock" or something a sale adds. */
    kind: string;
    /** Below 0 when pieces left the shelf. */
    quantity: number;
    stockAfter: number;
    note: string;
}

export interface ISaveStockChange {
    ProductId: number;
    Date: string;
    Kind: StockKind;
    /** Pieces received or gone, always above 0. For "Counted" the pieces that are really on the shelf. */
    Quantity: number;
    Note: string;
    /** Only for "Received": what all pieces cost together. The API keeps the cost of one piece in the product. */
    TotalCost: number | null;
    Supplier: string;
    /** How it was paid. The API then also adds an expense in "Products for sale". Null adds none. */
    ExpenseMethod: PaymentMethod | null;
}
