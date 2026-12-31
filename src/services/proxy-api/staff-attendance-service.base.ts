import { Observable } from 'rxjs';
import { ISaveStaffLeave, ISaveStaffMark, IStaffLeave, IStaffMark } from '../../app/dataModels/models/IStaffAttendance';

export abstract class StaffAttendanceServiceBase {
    /** Both days included, written as "2026-12-31". */
    abstract getMarks(from: string, to: string): Observable<IStaffMark[]>;
    /** Replaces the mark this person has on this day, if there is one. */
    abstract saveMark(mark: ISaveStaffMark): Observable<any>;
    abstract removeMark(staffId: number, date: string): Observable<any>;
    abstract getLeaves(): Observable<IStaffLeave[]>;
    abstract addLeave(leave: ISaveStaffLeave): Observable<any>;
    abstract updateLeave(leave: ISaveStaffLeave): Observable<any>;
    abstract removeLeave(leaveId: number): Observable<any>;
}
