import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IClassBooking, IGymClass, ISaveClass, ISaveClassBooking } from '../../app/dataModels/models/IGymClass';
import { ClassServiceBase } from '../proxy-api/class-service.base';

@Injectable({
  providedIn: 'root'
})
export class ClassService extends ClassServiceBase {
  private readonly classUrl = `${environment.endPointUrl}api/Class`;
  private readonly bookingUrl = `${environment.endPointUrl}api/ClassBooking`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getClasses(): Observable<IGymClass[]> {
    return this.httpClient.get<IGymClass[]>(this.classUrl);
  }

  override add(gymClass: ISaveClass): Observable<any> {
    return this.httpClient.post(this.classUrl, gymClass);
  }

  override update(gymClass: ISaveClass): Observable<any> {
    return this.httpClient.put(`${this.classUrl}/${gymClass.ClassId}`, gymClass);
  }

  override remove(classId: number): Observable<any> {
    return this.httpClient.delete(`${this.classUrl}/${classId}`);
  }

  override getBookings(from: string, to: string): Observable<IClassBooking[]> {
    return this.httpClient.get<IClassBooking[]>(`${this.bookingUrl}?from=${from}&to=${to}`);
  }

  override book(booking: ISaveClassBooking): Observable<any> {
    return this.httpClient.post(this.bookingUrl, booking);
  }

  override cancelBooking(bookingId: number): Observable<any> {
    return this.httpClient.delete(`${this.bookingUrl}/${bookingId}`);
  }
}
