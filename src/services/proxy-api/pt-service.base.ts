import { Observable } from 'rxjs';
import { IPtPlan, ISavePtPlan, ISavePtSession, SessionStatus } from '../../app/dataModels/models/IPtPlan';

export abstract class PtServiceBase {
    /** All plans with their sessions. */
    abstract getPlans(): Observable<IPtPlan[]>;
    abstract add(plan: ISavePtPlan): Observable<any>;
    abstract update(plan: ISavePtPlan): Observable<any>;
    abstract remove(planId: number): Observable<any>;
    abstract addSession(session: ISavePtSession): Observable<any>;
    abstract setStatus(sessionId: number, status: SessionStatus): Observable<any>;
    abstract cancelSession(sessionId: number): Observable<any>;
}
