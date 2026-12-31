/** One visit of a member. Times are in the gym's own time, as text such as "2026-12-31T18:05:00". */
export interface IVisit {
    visitId: number;
    userId: number;
    memberName: string;
    checkIn: string;
    /** Empty while the member is in the gym, or when nobody checked them out. */
    checkOut?: string | null;
}

export interface ICheckIn {
    UserId: number;
    CheckIn: string;
}
