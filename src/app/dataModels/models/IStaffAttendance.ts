export const markStatuses = ['Present', 'Half day', 'Absent'] as const;
export type MarkStatus = typeof markStatuses[number];

/** How one person was there on one day. There is one at most for a person and a day. */
export interface IStaffMark {
    staffId: number;
    /** "2026-12-31" */
    date: string;
    status: MarkStatus;
    /** "06:05", or null when nobody wrote it down. */
    checkIn: string | null;
    /** Before checkIn when the work ended on the next day. */
    checkOut: string | null;
}

export interface ISaveStaffMark {
    StaffId: number;
    Date: string;
    Status: MarkStatus;
    CheckIn: string | null;
    CheckOut: string | null;
}

export const leaveKinds = ['Sick leave', 'Casual leave', 'Paid holiday', 'Unpaid leave'];
export type LeaveStatus = 'Requested' | 'Approved' | 'Refused';

export interface IStaffLeave {
    leaveId: number;
    staffId: number;
    kind: string;
    /** First and last day, both included. */
    from: string;
    to: string;
    reason: string;
    status: LeaveStatus;
}

export interface ISaveStaffLeave {
    LeaveId: number;
    StaffId: number;
    Kind: string;
    From: string;
    To: string;
    Reason: string;
    Status: LeaveStatus;
}
