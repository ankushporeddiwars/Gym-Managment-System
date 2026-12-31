import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IDiet, IDietAssignment, ISaveDiet, ISaveDietAssignment } from '../../app/dataModels/models/IDiet';
import { DietServiceBase } from '../proxy-api/diet-service.base';

@Injectable({
  providedIn: 'root'
})
export class DietService extends DietServiceBase {
  private readonly dietUrl = `${environment.endPointUrl}api/Diet`;
  private readonly assignmentUrl = `${environment.endPointUrl}api/DietAssignment`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getDiets(): Observable<IDiet[]> {
    return this.httpClient.get<IDiet[]>(this.dietUrl);
  }

  override add(diet: ISaveDiet): Observable<any> {
    return this.httpClient.post(this.dietUrl, diet);
  }

  override update(diet: ISaveDiet): Observable<any> {
    return this.httpClient.put(`${this.dietUrl}/${diet.DietId}`, diet);
  }

  override remove(dietId: number): Observable<any> {
    return this.httpClient.delete(`${this.dietUrl}/${dietId}`);
  }

  override getAssignments(): Observable<IDietAssignment[]> {
    return this.httpClient.get<IDietAssignment[]>(this.assignmentUrl);
  }

  override assign(assignment: ISaveDietAssignment): Observable<any> {
    return this.httpClient.post(this.assignmentUrl, assignment);
  }

  override unassign(assignmentId: number): Observable<any> {
    return this.httpClient.delete(`${this.assignmentUrl}/${assignmentId}`);
  }
}
