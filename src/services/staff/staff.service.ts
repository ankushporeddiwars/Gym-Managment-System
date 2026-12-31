import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { ISaveStaff, ISaveStaffDocument, IStaff, IStaffDocument } from '../../app/dataModels/models/IStaff';
import { StaffServiceBase } from '../proxy-api/staff-service.base';

@Injectable({
  providedIn: 'root'
})
export class StaffService extends StaffServiceBase {
  private readonly url = `${environment.endPointUrl}api/Staff`;
  private readonly documentUrl = `${environment.endPointUrl}api/StaffDocument`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getStaff(): Observable<IStaff[]> {
    return this.httpClient.get<IStaff[]>(this.url);
  }

  override add(staff: ISaveStaff): Observable<any> {
    return this.httpClient.post(this.url, staff);
  }

  override update(staff: ISaveStaff): Observable<any> {
    return this.httpClient.put(`${this.url}/${staff.StaffId}`, staff);
  }

  override remove(staffId: number): Observable<any> {
    return this.httpClient.delete(`${this.url}/${staffId}`);
  }

  override getDocuments(staffId: number): Observable<IStaffDocument[]> {
    return this.httpClient.get<IStaffDocument[]>(`${this.documentUrl}?staffId=${staffId}`);
  }

  override getFile(documentId: number): Observable<{ content: string }> {
    return this.httpClient.get<{ content: string }>(`${this.documentUrl}/${documentId}`);
  }

  override addDocument(document: ISaveStaffDocument): Observable<any> {
    return this.httpClient.post(this.documentUrl, document);
  }

  override removeDocument(documentId: number): Observable<any> {
    return this.httpClient.delete(`${this.documentUrl}/${documentId}`);
  }
}
