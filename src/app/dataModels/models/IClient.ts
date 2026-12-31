/** A gym that bought the application. Only the seller of the application sees this. */
export interface IClient {
    /** Keeps the data of the gyms apart and is part of their addresses. Never changes. */
    code: string;
    name: string;
    city: string;
    contactName: string;
    phone: string;
    email: string;
    /** The first admin, who creates all other users of the gym. */
    adminUserName: string;
    /** Last day that is paid. Null: no end. */
    paidUntil: string | null;
    note: string;
    /** Off: nobody of this gym can sign in and its page is hidden. The data stays. */
    isActive: boolean;
    createdOn: string;
    memberCount: number;
}

export interface ISaveClient {
    Code: string;
    Name: string;
    City: string;
    ContactName: string;
    Phone: string;
    Email: string;
    AdminUserName: string;
    PaidUntil: string | null;
    Note: string;
    IsActive: boolean;
    /** For a new client, or to help an admin who forgot it. Null keeps the old one. */
    AdminPassword: string | null;
}
