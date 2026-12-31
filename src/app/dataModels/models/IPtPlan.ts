/** A missed session is used too. One that is cancelled in time is removed instead. */
export type SessionStatus = 'Planned' | 'Done' | 'Missed';

export interface IPtSession {
    sessionId: number;
    /** "2026-12-31" */
    date: string;
    /** "18:30" */
    start: string;
    minutes: number;
    status: SessionStatus;
}

/** A number of personal training sessions of one member with one trainer. */
export interface IPtPlan {
    planId: number;
    userId: number;
    memberName: string;
    trainer: string;
    goal: string;
    sessionCount: number;
    /** First and last day on which the sessions can be used, both included. */
    startDate: string;
    endDate: string;
    sessions: IPtSession[];
}

export interface ISavePtPlan {
    PlanId: number;
    UserId: number;
    Trainer: string;
    Goal: string;
    SessionCount: number;
    StartDate: string;
    EndDate: string;
}

export interface ISavePtSession {
    PlanId: number;
    Date: string;
    Start: string;
    Minutes: number;
}
