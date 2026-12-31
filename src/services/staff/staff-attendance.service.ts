import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { ISaveStaffLeave, ISaveStaffMark, IStaffLeave, IStaffMark } from '../../app/dataModels/models/IStaffAttendance';
import { StaffAttendanceServiceBase } from '../proxy-api/staff-attendance-service.base';

@Injectable({
  providedIn: 'root'
})
export class StaffAttendanceService extends StaffAttendanceServiceBase {
  private readonly markUrl = `${environment.endPointUrl}api/StaffAttendance`;
  private readonly leaveUrl = `${environment.endPointUrl}api/StaffLeave`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getMarks(from: string, to: string): Observable<IStaffMark[]> {
    return this.httpClient.get<IStaffMark[]>(`${this.markUrl}?from=${from}&to=${to}`);
  }

  override saveMark(mark: ISaveStaffMark): Observable<any> {
    return this.httpClient.put(this.markUrl, mark);
  }

  override removeMark(staffId: number, date: string): Observable<any> {
    return this.httpClient.delete(`${this.markUrl}?staffId=${staffId}&date=${date}`);
  }

  override getLeaves(): Observable<IStaffLeave[]> {
    return this.httpClient.get<IStaffLeave[]>(this.leaveUrl);
  }

  override addLeave(leave: ISaveStaffLeave): Observable<any> {
    return this.httpClient.post(this.leaveUrl, leave);
  }

  override updateLeave(leave: ISaveStaffLeave): Observable<any> {
    return this.httpClient.put(`${this.leaveUrl}/${leave.LeaveId}`, leave);
  }

  override removeLeave(leaveId: number): Observable<any> {
    return this.httpClient.delete(`${this.leaveUrl}/${leaveId}`);
  }
}
