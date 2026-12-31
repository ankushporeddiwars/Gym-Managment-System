import { Observable } from 'rxjs';
import { IClassBooking, IGymClass, ISaveClass, ISaveClassBooking } from '../../app/dataModels/models/IGymClass';

export abstract class ClassServiceBase {
    abstract getClasses(): Observable<IGymClass[]>;
    abstract add(gymClass: ISaveClass): Observable<any>;
    /** Bookings on days when the class is no longer held are removed. */
    abstract update(gymClass: ISaveClass): Observable<any>;
    /** Removes the class and its bookings. */
    abstract remove(classId: number): Observable<any>;
    /** Bookings from the first to the last day, both included. Days are text such as "2026-12-31". */
    abstract getBookings(from: string, to: string): Observable<IClassBooking[]>;
    abstract book(booking: ISaveClassBooking): Observable<any>;
    abstract cancelBooking(bookingId: number): Observable<any>;
}
