import { Observable } from 'rxjs';
import { ICheckIn, IVisit } from '../../app/dataModels/models/IVisit';

export abstract class AttendanceServiceBase {
    /** Visits from the first to the last day, both included. Days are text such as "2026-12-31". */
    abstract getVisits(from: string, to: string): Observable<IVisit[]>;
    abstract checkIn(visit: ICheckIn): Observable<any>;
    abstract checkOut(visitId: number, time: string): Observable<any>;
    /** Removes a check-in made by mistake. */
    abstract remove(visitId: number): Observable<any>;
}
