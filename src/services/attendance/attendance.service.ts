import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { ICheckIn, IVisit } from '../../app/dataModels/models/IVisit';
import { AttendanceServiceBase } from '../proxy-api/attendance-service.base';

@Injectable({
  providedIn: 'root'
})
export class AttendanceService extends AttendanceServiceBase {
  private readonly url = `${environment.endPointUrl}api/Attendance`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getVisits(from: string, to: string): Observable<IVisit[]> {
    return this.httpClient.get<IVisit[]>(`${this.url}?from=${from}&to=${to}`);
  }

  override checkIn(visit: ICheckIn): Observable<any> {
    return this.httpClient.post(this.url, visit);
  }

  override checkOut(visitId: number, time: string): Observable<any> {
    return this.httpClient.post(`${this.url}/CheckOut/${visitId}`, { CheckOut: time });
  }

  override remove(visitId: number): Observable<any> {
    return this.httpClient.delete(`${this.url}/${visitId}`);
  }
}
