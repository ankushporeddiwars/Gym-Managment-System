/** Sent to the API to pause a membership. Both days are included. */
export interface IFreeze {
    UserId: number;
    From: Date;
    To: Date;
    Reason: string;
    /** End of the membership, moved by the frozen days. */
    EndDate: Date;
}

/** Sent to the API to end a freeze early, or to remove one that has not started. */
export interface IResume {
    UserId: number;
    /** First day the member can train again. */
    On: Date;
    /** End of the membership, without the frozen days that were not used. */
    EndDate: Date;
}

/** Sent to the API to end a membership today. */
export interface ICancelMembership {
    UserId: number;
    /** Last day of the membership. */
    On: Date;
    Reason: string;
}
