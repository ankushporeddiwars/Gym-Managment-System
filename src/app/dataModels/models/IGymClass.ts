/** A class that is held every week. */
export interface IGymClass {
    classId: number;
    name: string;
    trainer: string;
    room: string;
    /** Days of the week it is held on: 1 is Monday, 7 is Sunday. */
    days: number[];
    /** "18:30" */
    start: string;
    minutes: number;
    /** Places. Whoever books after that is on the waiting list. */
    capacity: number;
}

export interface ISaveClass {
    ClassId: number;
    Name: string;
    Trainer: string;
    Room: string;
    Days: number[];
    Start: string;
    Minutes: number;
    Capacity: number;
}

/**
 * A place in one class on one day. The bookings with the lowest IDs have the places and the rest wait,
 * so the first one waiting moves up by itself when somebody cancels.
 */
export interface IClassBooking {
    bookingId: number;
    classId: number;
    /** "2026-12-31" */
    date: string;
    userId: number;
    memberName: string;
}

export interface ISaveClassBooking {
    ClassId: number;
    Date: string;
    UserId: number;
}
