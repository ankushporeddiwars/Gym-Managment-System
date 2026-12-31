export const staffRoles = ['Trainer', 'Manager', 'Front desk', 'Cleaner', 'Security', 'Accountant', 'Other'];
export const documentKinds = ['ID proof', 'Address proof', 'Certificate', 'Contract', 'Photo', 'Other'];

/** The same working hours on some days of every week. */
export interface IShift {
    /** 1 for Monday to 7 for Sunday */
    days: number[];
    /** "06:00" */
    start: string;
    /** Before the start when the shift ends on the next day. */
    end: string;
}

export interface IStaff {
    staffId: number;
    /** As in the class schedule and the training plans, where trainers are known by name. */
    name: string;
    role: string;
    contactNumber: number;
    email: string;
    address: string;
    /** Somebody to call in an emergency: name and phone. */
    emergencyContact: string;
    /** "2026-12-31" */
    joinedOn: string;
    /** The last working day, or null. */
    leftOn: string | null;
    /** A month, or null when it is not known. */
    salary: number | null;
    /** What a trainer gets on top for every personal training session that took place. */
    sessionPay?: number | null;
    note: string;
    shifts: IShift[];
}

export interface ISaveStaff {
    StaffId: number;
    Name: string;
    Role: string;
    ContactNumber: number;
    Email: string;
    Address: string;
    EmergencyContact: string;
    JoinedOn: string;
    LeftOn: string | null;
    Salary: number | null;
    SessionPay: number | null;
    Note: string;
    Shifts: { Days: number[]; Start: string; End: string }[];
}

/** Without the file itself, which is only loaded to download it. */
export interface IStaffDocument {
    documentId: number;
    staffId: number;
    kind: string;
    fileName: string;
    /** Bytes */
    size: number;
    addedOn: string;
}

export interface ISaveStaffDocument {
    StaffId: number;
    Kind: string;
    FileName: string;
    Size: number;
    AddedOn: string;
    /** The file as base64 text. */
    Content: string;
}
